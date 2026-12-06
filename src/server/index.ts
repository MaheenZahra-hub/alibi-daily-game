import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { createServer, context, getServerPort, reddit, redis } from '@devvit/web/server';
import { CRIME_CASES, getCaseByDay } from '../client/cases';
import {
  CrimeCase,
  DailyStateResponse,
  SolveRequest,
  SolveResponse,
  StagedRoom,
  StageRequest,
  StageResponse,
} from '../shared/types';

const app = new Hono();
const api = new Hono();
const internal = new Hono();

const EPOCH_UTC = Date.UTC(2026, 11, 1); // Dec 1, 2026
const DAY_MS = 24 * 60 * 60 * 1000;

function getDayNumber(): number {
  return Math.max(0, Math.floor((Date.now() - EPOCH_UTC) / DAY_MS));
}

function resolveCase(requestedCaseId: string | undefined, day: number): CrimeCase {
  if (requestedCaseId) {
    const matched = CRIME_CASES.find((c) => c.id === requestedCaseId);
    if (matched) return matched;
  }
  return getCaseByDay(day);
}

function isValidThreeUniqueCaseProps(ids: unknown, crimeCase: CrimeCase): ids is [string, string, string] {
  if (!Array.isArray(ids) || ids.length !== 3) return false;
  const validPropIds = new Set(crimeCase.props.map((p) => p.id));
  const uniqueIds = new Set<string>();

  for (const rawId of ids) {
    if (typeof rawId !== 'string') return false;
    const id = rawId.trim();
    if (!id || !validPropIds.has(id) || uniqueIds.has(id)) return false;
    uniqueIds.add(id);
  }

  return uniqueIds.size === 3;
}

// GET /api/daily — Load today's case, user streak, and one community-staged room
api.get('/daily', async (c) => {
  const day = getDayNumber();
  const caseData = getCaseByDay(day);
  const username = (await reddit.getCurrentUsername()) ?? 'sleuth';

  const streakKey = `alibi:streak:${username}`;
  const solvedKey = `alibi:solved:${day}:${username}`;
  const userRoomKey = `alibi:room:${day}:${username}`;
  const roomPoolKey = `alibi:pool:${day}`;

  const [streakRaw, solvedRaw, userRoomRaw, poolMembers] = await Promise.all([
    redis.get(streakKey),
    redis.get(solvedKey),
    redis.get(userRoomKey),
    redis.zRange(roomPoolKey, 0, 24),
  ]);

  let myRoomStats = { hasStaged: false, fooledCount: 0, caughtCount: 0 };
  if (userRoomRaw) {
    try {
      const parsed: StagedRoom = JSON.parse(userRoomRaw);
      myRoomStats = {
        hasStaged: true,
        fooledCount: Math.max(0, Number(parsed.fooledCount ?? 0)),
        caughtCount: Math.max(0, Number(parsed.caughtCount ?? 0)),
      };
    } catch {
      // Ignore malformed stored room JSON
    }
  }

  let communityRoom: StagedRoom | null = null;
  const otherAuthors = poolMembers
    .map((m) => m.member)
    .filter((author) => author && author !== username);

  if (otherAuthors.length > 0) {
    const pick = otherAuthors[Math.floor(Math.random() * otherAuthors.length)];
    const rawRoom = await redis.get(`alibi:room:${day}:${pick}`);
    if (rawRoom) {
      try {
        communityRoom = JSON.parse(rawRoom);
      } catch {
        communityRoom = null;
      }
    }
  }

  const payload: DailyStateResponse = {
    username,
    caseData,
    alreadySolvedToday: Boolean(solvedRaw),
    previousScore: solvedRaw ? Number(solvedRaw) : null,
    streak: Math.max(0, Number(streakRaw ?? 0)),
    myRoomStats,
    communityRoom,
  };

  return c.json(payload);
});

// POST /api/solve — Validate 3 selected props against official case or player room
api.post('/solve', async (c) => {
  const day = getDayNumber();
  const username = (await reddit.getCurrentUsername()) ?? 'sleuth';
  const body = await c.req.json<SolveRequest>();
  const caseData = resolveCase(body?.caseId, day);

  if (!isValidThreeUniqueCaseProps(body?.selectedIds, caseData)) {
    return c.json({ error: 'Select 3 distinct valid props from the case.' }, 400);
  }

  let correctIds: string[] = [...caseData.officialTamperedIds];
  let roomAuthor = 'Official Daily Case';
  let targetRoom: StagedRoom | null = null;

  const isOfficialRoom = body.roomId === 'official';

  if (!isOfficialRoom) {
    const prefix = `room-${day}-`;
    if (typeof body.roomId !== 'string' || !body.roomId.startsWith(prefix)) {
      return c.json({ error: 'Invalid room ID for the current day.' }, 400);
    }

    const author = body.roomId.slice(prefix.length).trim();
    if (!author) {
      return c.json({ error: 'Missing staged room author.' }, 400);
    }

    const rawRoom = await redis.get(`alibi:room:${day}:${author}`);
    if (!rawRoom) {
      return c.json({ error: 'Staged room not found.' }, 404);
    }

    targetRoom = JSON.parse(rawRoom) as StagedRoom;
    correctIds = [...targetRoom.tamperedIds];
    roomAuthor = `u/${targetRoom.author}`;
  }

  const matchedCount = body.selectedIds.filter((id) => correctIds.includes(id)).length;
  const won = matchedCount === 3;

  const streakKey = `alibi:streak:${username}`;
  const solvedKey = `alibi:solved:${day}:${username}`;
  let streak = Math.max(0, Number((await redis.get(streakKey)) ?? 0));

  if (isOfficialRoom) {
    const alreadySolved = await redis.get(solvedKey);
    if (!alreadySolved && won) {
      streak += 1;
      await Promise.all([
        redis.set(streakKey, String(streak)),
        redis.set(solvedKey, String(matchedCount)),
      ]);
    }
  } else if (targetRoom) {
    if (won) {
      targetRoom.caughtCount += 1;
    } else {
      targetRoom.fooledCount += 1;
    }
    await redis.set(`alibi:room:${day}:${targetRoom.author}`, JSON.stringify(targetRoom));
  }

  const response: SolveResponse = {
    correctIds,
    matchedCount,
    won,
    streak,
    roomAuthor,
  };

  return c.json(response);
});

// POST /api/stage — Save player's 20-second cover-up room to Redis
api.post('/stage', async (c) => {
  const day = getDayNumber();
  const username = (await reddit.getCurrentUsername()) ?? 'sleuth';
  const body = await c.req.json<StageRequest>();
  const caseData = resolveCase(body?.caseId, day);

  if (!isValidThreeUniqueCaseProps(body?.tamperedIds, caseData)) {
    return c.json({ error: 'Select 3 distinct valid props to tamper with.' }, 400);
  }

  const roomId = `room-${day}-${username}`;
  const room: StagedRoom = {
    roomId,
    caseId: caseData.id,
    author: username,
    tamperedIds: body.tamperedIds,
    fooledCount: 0,
    caughtCount: 0,
  };

  await Promise.all([
    redis.set(`alibi:room:${day}:${username}`, JSON.stringify(room)),
    redis.zAdd(`alibi:pool:${day}`, { member: username, score: Date.now() }),
  ]);

  const response: StageResponse = { ok: true, roomId };
  return c.json(response);
});

// Moderator menu & app install endpoints to create the Interactive Post
async function createDailyPost() {
  const { subredditName } = context;
  if (!subredditName) throw new Error('Missing subredditName in context');

  const day = getDayNumber();
  const caseData = getCaseByDay(day);

  return reddit.submitCustomPost({
    subredditName,
    title: `🕵️ ALIBI — ${caseData.title}`,
    entry: 'default',
  });
}

internal.post('/on-app-install', async (c) => {
  const post = await createDailyPost();
  return c.json({ status: 'ok', postId: post.id });
});

internal.post('/menu/post-create', async (c) => {
  const post = await createDailyPost();
  return c.json({
    navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
  });
});

app.route('/api', api);
app.route('/internal', internal);

serve({
  fetch: app.fetch,
  createServer,
  port: getServerPort(),
});
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CrimeCase,
  DailyStateResponse,
  RoomProp,
  SolveResponse,
  StagedRoom,
} from '../shared/types';
import { CRIME_CASES } from './cases';
import { RoomBoard } from './components/RoomBoard';
import { EndCard } from './components/EndCard';

type ScreenMode = 'splash' | 'detective' | 'criminal' | 'end';
type MenuSheet = 'none' | 'mode-select' | 'case-picker' | 'how-to-play';

const CRIME_PLANS = [
  {
    id: 'false-alibi',
    title: 'False Alibi',
    detail: 'Rig the clock & shift props to frame a clean getaway.',
  },
  {
    id: 'smash-grab',
    title: 'Smash & Grab',
    detail: 'Alter 3 key objects fast before the 20s clock hits zero.',
  },
  {
    id: 'diversion',
    title: 'Diversion',
    detail: 'Leave loud clues on obvious props to mislead detectives.',
  },
] as const;

// Extra scene fallback in case CRIME_CASES only defines one case
const EXTRA_SCENES: CrimeCase[] = [
  {
    ...CRIME_CASES[0],
    id: 'case-midnight-vault',
    title: 'CASE #02: THE MIDNIGHT VAULT',
    subtitle: 'Someone slipped past security in the study before dawn.',
  },
];

export default function App() {
  const availableCases = useMemo(() => {
    if (CRIME_CASES.length >= 2) return CRIME_CASES;
    const merged = [...CRIME_CASES];
    for (const extra of EXTRA_SCENES) {
      if (!merged.some((c) => c.id === extra.id)) {
        merged.push(extra);
      }
    }
    return merged;
  }, []);

  const manualCaseSelectionRef = useRef(false);

  const [mode, setMode] = useState<ScreenMode>('splash');
  const [activeSheet, setActiveSheet] = useState<MenuSheet>('none');
  const [selectedRole, setSelectedRole] = useState<'detective' | 'criminal'>('detective');
  const [crimePlanId, setCrimePlanId] = useState<string>(CRIME_PLANS[0].id);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [caseData, setCaseData] = useState<CrimeCase>(availableCases[0]);
  const [streak, setStreak] = useState(0);
  const [hasStaged, setHasStaged] = useState(false);
  const [myRoomStats, setMyRoomStats] = useState({ fooledCount: 0, caughtCount: 0 });
  const [communityRoom, setCommunityRoom] = useState<StagedRoom | null>(null);

  const [activeRoomId, setActiveRoomId] = useState<string>('official');
  const [activeAuthor, setActiveAuthor] = useState<string>('Official Case');
  const [activeTamperedIds, setActiveTamperedIds] = useState<string[]>(
    availableCases[0].officialTamperedIds
  );

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspectedProp, setInspectedProp] = useState<RoomProp | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState(2);
  const [timeLeft, setTimeLeft] = useState(20);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Tap any prop on the board to inspect details and pick 3 tampered items.'
  );
  const [solveResult, setSolveResult] = useState<SolveResponse | null>(null);

  useEffect(() => {
    fetch('/api/daily')
      .then((res) => {
        if (!res.ok) throw new Error('Offline');
        return res.json();
      })
      .then((data: DailyStateResponse) => {
        if (!manualCaseSelectionRef.current && data.caseData) {
          setCaseData(data.caseData);
          setActiveTamperedIds(data.caseData.officialTamperedIds);
        }
        setStreak(data.streak);
        setHasStaged(data.myRoomStats.hasStaged);
        setMyRoomStats({
          fooledCount: data.myRoomStats.fooledCount,
          caughtCount: data.myRoomStats.caughtCount,
        });
        setCommunityRoom(data.communityRoom);
      })
      .catch(() => {
        // Standalone local preview fallback
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSelectCase = useCallback((chosenCase: CrimeCase) => {
    manualCaseSelectionRef.current = true;
    setCaseData(chosenCase);
  }, []);

  const launchGameplay = useCallback(
    (
      role: 'detective' | 'criminal',
      chosenCase: CrimeCase,
      customRoom?: StagedRoom | null
    ) => {
      manualCaseSelectionRef.current = true;
      setCaseData(chosenCase);
      setSelectedRole(role);
      setActiveSheet('none');
      setSelectedIds([]);
      setInspectedProp(null);
      setSolveResult(null);

      if (role === 'detective') {
        if (customRoom) {
          setActiveRoomId(customRoom.roomId);
          setActiveAuthor(`u/${customRoom.author}`);
          setActiveTamperedIds(customRoom.tamperedIds);
          setStatusMessage(
            `Investigating u/${customRoom.author}'s staged scene — pick 3 tampered props.`
          );
        } else {
          setActiveRoomId('official');
          setActiveAuthor('Official Case');
          setActiveTamperedIds(chosenCase.officialTamperedIds);
          setStatusMessage(
            'Read the 3 clues above, tap props to inspect, and select 3 tampered items.'
          );
        }
        setAttemptsLeft(2);
        setMode('detective');
      } else {
        setActiveRoomId('staged');
        setActiveAuthor('Criminal');
        setTimeLeft(20);
        setStatusMessage(
          `Scene: ${chosenCase.title}. Pick 3 props to alter before the 20s timer hits 0.`
        );
        setMode('criminal');
      }
    },
    []
  );

  const commitCrime = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);

    const finalSelection = [...selectedIds];
    for (const prop of caseData.props) {
      if (finalSelection.length >= 3) break;
      if (!finalSelection.includes(prop.id)) finalSelection.push(prop.id);
    }
    const threeProps = finalSelection.slice(0, 3) as [string, string, string];

    try {
      const res = await fetch('/api/stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: caseData.id,
          tamperedIds: threeProps,
        }),
      });
      if (!res.ok) throw new Error('Local fallback');
    } catch {
      setCommunityRoom({
        roomId: `local-${caseData.id}`,
        caseId: caseData.id,
        author: 'you_criminal',
        tamperedIds: threeProps,
        fooledCount: 0,
        caughtCount: 0,
      });
      setStatusMessage('Offline preview: staged crime saved locally.');
    } finally {
      setHasStaged(true);
      setSolveResult(null);
      setSubmitting(false);
      setMode('end');
    }
  }, [caseData, selectedIds, submitting]);

  useEffect(() => {
    if (mode !== 'criminal') return;
    if (timeLeft <= 0) {
      void commitCrime();
      return;
    }
    const timer = setTimeout(() => {
      setTimeLeft((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearTimeout(timer);
  }, [mode, timeLeft, commitCrime]);

  const handleInspectProp = (prop: RoomProp) => {
    setInspectedProp(prop);
    const note = mode === 'criminal' ? prop.tamperedNote : prop.normalNote;
    setStatusMessage(`${prop.label}: ${note}`);
  };

  const toggleProp = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleAccuse = async () => {
    if (selectedIds.length !== 3 || submitting) return;
    setSubmitting(true);

    try {
      let result: SolveResponse;
      try {
        const res = await fetch('/api/solve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            caseId: caseData.id,
            roomId: activeRoomId,
            selectedIds,
          }),
        });
        if (!res.ok) throw new Error('Local fallback');
        result = await res.json();
      } catch {
        const matchedCount = selectedIds.filter((id) =>
          activeTamperedIds.includes(id)
        ).length;
        const won = matchedCount === 3;
        const nextStreak = won ? streak + 1 : streak;
        result = {
          correctIds: activeTamperedIds,
          matchedCount,
          won,
          streak: nextStreak,
          roomAuthor: activeAuthor,
        };
      }

      if (result.won || attemptsLeft <= 1) {
        setStreak(result.streak);
        setSolveResult(result);
        setMode('end');
      } else {
        setAttemptsLeft((a) => a - 1);
        setStatusMessage(
          `${result.matchedCount}/3 matched — review the clues. 1 guess remaining!`
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-[#18110c] text-xs font-black uppercase tracking-widest text-[#f5e8c7]">
        Opening Case File...
      </div>
    );
  }

  // ONBOARDING DESK MENU + POPUP CARD
  if (mode === 'splash') {
    return (
      <div className="h-full w-full flex items-center justify-center p-4 bg-[#18110c]">
        <div className="relative w-full max-w-3xl min-h-[430px] bg-[#24170e] border-2 border-[#14110f] rounded-2xl overflow-hidden shadow-2xl flex flex-col justify-between p-6">
          {/* Illustrated Corkboard & Desk Artwork Layer */}
          <svg
            viewBox="0 0 760 430"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <pattern id="splashCork" width="16" height="16" patternUnits="userSpaceOnUse">
                <rect width="16" height="16" fill="#6e472b" />
                <circle cx="3" cy="4" r="1" fill="#54341d" />
                <circle cx="11" cy="9" r="1.2" fill="#825636" />
              </pattern>
              <linearGradient id="splashDesk" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b2314" />
                <stop offset="100%" stopColor="#190e07" />
              </linearGradient>
            </defs>

            {/* Corkboard Upper Area */}
            <rect x="0" y="0" width="760" height="295" fill="url(#splashCork)" />

            {/* Pinned Case Clues & Red String on Right Side */}
            <polygon
              points="365,65 468,58 474,142 370,148"
              fill="#fef3c7"
              stroke="#14110f"
              strokeWidth="2"
            />
            <circle cx="418" cy="68" r="4" fill="#dc2626" />
            <line x1="382" y1="88" x2="454" y2="84" stroke="#78716c" strokeWidth="2" />
            <line x1="382" y1="104" x2="442" y2="100" stroke="#78716c" strokeWidth="2" />
            <line x1="382" y1="120" x2="450" y2="116" stroke="#78716c" strokeWidth="2" />

            <rect
              x="520"
              y="72"
              width="102"
              height="78"
              fill="#fde047"
              stroke="#14110f"
              strokeWidth="2"
              transform="rotate(3 571 111)"
            />
            <circle cx="570" cy="78" r="4" fill="#dc2626" />
            <line x1="534" y1="98" x2="606" y2="100" stroke="#713f12" strokeWidth="2" />
            <line x1="534" y1="115" x2="594" y2="117" stroke="#713f12" strokeWidth="2" />

            <polygon
              points="642,58 724,64 718,138 636,132"
              fill="#fffbeb"
              stroke="#14110f"
              strokeWidth="2"
            />
            <circle cx="680" cy="66" r="4" fill="#dc2626" />

            <path
              d="M 418,68 L 570,78 L 680,66 L 545,192"
              fill="none"
              stroke="#dc2626"
              strokeWidth="2.2"
              opacity="0.88"
            />

            {/* Manila Case Folder Pinned */}
            <rect
              x="478"
              y="168"
              width="136"
              height="92"
              rx="4"
              fill="#e7c888"
              stroke="#14110f"
              strokeWidth="2.2"
              transform="rotate(-2 546 214)"
            />
            <circle cx="546" cy="174" r="4" fill="#dc2626" />

            {/* Wooden Desk Surface */}
            <rect x="0" y="292" width="760" height="138" fill="url(#splashDesk)" />
            <line x1="0" y1="292" x2="760" y2="292" stroke="#14110f" strokeWidth="3.5" />

            {/* Desk Mug & Steam on Right */}
            <rect
              x="585"
              y="252"
              width="44"
              height="40"
              rx="5"
              fill="#fef3c7"
              stroke="#14110f"
              strokeWidth="2.4"
            />
            <path
              d="M 629,260 Q 644,260 644,272 Q 644,284 629,284"
              fill="none"
              stroke="#fef3c7"
              strokeWidth="3.5"
            />
            <path
              d="M 602,242 Q 597,232 604,222"
              fill="none"
              stroke="#fde68a"
              strokeWidth="2"
              opacity="0.55"
            />
            <path
              d="M 614,244 Q 609,234 616,224"
              fill="none"
              stroke="#fde68a"
              strokeWidth="2"
              opacity="0.55"
            />
          </svg>

          {/* Top Bar */}
          <div className="flex items-center justify-between z-10">
            <span className="px-3 py-1 rounded bg-[#fef3c7] text-[#14110f] border-2 border-[#14110f] text-[10px] font-black uppercase tracking-widest shadow">
              ALIBI • {caseData.title}
            </span>
            <span className="px-3 py-1 rounded bg-[#14110f] text-[#fde047] border border-[#5c3824] text-xs font-black">
              Streak: {streak}d
            </span>
          </div>

          {/* Left Menu Stack (Unsolved Case style) */}
          <div className="relative z-10 my-auto py-4 max-w-xs space-y-3">
            <div className="inline-block bg-[#fef3c7] text-[#14110f] border-2 border-[#14110f] px-4 py-2 rounded-lg -rotate-1 shadow-md">
              <h1 className="text-3xl font-black tracking-tight leading-none">ALIBI</h1>
              <p className="text-[11px] font-extrabold text-[#991b1b] uppercase tracking-wider mt-1">
                {selectedRole === 'detective' ? 'Detective Docket' : 'Criminal Scene'}
              </p>
            </div>

            <div className="flex flex-col items-start gap-2 pt-1">
              <button
                onClick={() => setActiveSheet('mode-select')}
                className="px-4 py-2 rounded-lg bg-[#991b1b] hover:bg-[#7f1d1d] text-white border-2 border-[#14110f] text-sm font-black tracking-wide shadow transition cursor-pointer"
              >
                Play Case &amp; Role
              </button>

              <button
                onClick={() => setActiveSheet('case-picker')}
                className="px-4 py-2 rounded-lg bg-[#fef3c7] hover:bg-[#fde68a] text-[#14110f] border-2 border-[#14110f] text-sm font-extrabold tracking-wide shadow transition cursor-pointer"
              >
                {selectedRole === 'detective' ? 'Select Case File' : 'Select Crime Scene'}
              </button>

              <button
                onClick={() => setActiveSheet('how-to-play')}
                className="px-4 py-2 rounded-lg bg-[#3b2314] hover:bg-[#4c2e1b] text-[#f5e8c7] border-2 border-[#14110f] text-xs font-extrabold tracking-wide transition cursor-pointer"
              >
                Case Rules
              </button>
            </div>
          </div>

          {/* Bottom Desk Strip */}
          <div className="relative z-10 flex items-center justify-between text-xs text-[#e7d8b9] bg-[#14110f]/90 border border-[#5c3824] rounded-xl px-3.5 py-2">
            <span className="truncate">
              Active Scene: <strong className="text-[#fde047]">{caseData.title}</strong>
            </span>
            <button
              onClick={() => launchGameplay(selectedRole, caseData)}
              className="px-3 py-1 rounded bg-[#fde047] hover:bg-[#facc15] text-[#14110f] font-black text-xs border border-[#14110f] shrink-0 cursor-pointer"
            >
              Quick Start →
            </button>
          </div>

          {/* POPUP CARD WHEN MENU OPTION IS CLICKED */}
          {activeSheet !== 'none' && (
            <div className="absolute inset-0 z-20 bg-black/65 flex items-center justify-center p-4">
              <div className="w-full max-w-lg bg-[#f5e8c7] text-[#14110f] border-2 border-[#14110f] rounded-2xl p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[#14110f]/20 pb-2.5">
                  <h2 className="text-base font-black uppercase tracking-wider">
                    {activeSheet === 'mode-select' && 'Choose Role & Scene'}
                    {activeSheet === 'case-picker' &&
                      (selectedRole === 'detective'
                        ? 'Select a Case to Solve'
                        : 'Select a Scene for Your Crime')}
                    {activeSheet === 'how-to-play' && 'How ALIBI Works'}
                  </h2>
                  <button
                    onClick={() => setActiveSheet('none')}
                    className="px-2.5 py-0.5 rounded bg-[#14110f] text-[#fef3c7] text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                {activeSheet === 'mode-select' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        onClick={() => setSelectedRole('detective')}
                        className={`text-left p-3.5 rounded-xl border-2 transition cursor-pointer ${
                          selectedRole === 'detective'
                            ? 'bg-[#dbeafe] border-[#1d4ed8]'
                            : 'bg-[#fffbeb] border-[#14110f]/60'
                        }`}
                      >
                        <div className="text-[10px] font-black uppercase tracking-widest text-[#1d4ed8]">
                          Detective
                        </div>
                        <div className="text-sm font-black mt-0.5">Solve the Crime</div>
                        <p className="text-xs text-[#44403c] mt-1">
                          Inspect props, read clues, and catch 3 tampered items.
                        </p>
                      </button>

                      <button
                        onClick={() => setSelectedRole('criminal')}
                        className={`text-left p-3.5 rounded-xl border-2 transition cursor-pointer ${
                          selectedRole === 'criminal'
                            ? 'bg-[#fef08a] border-[#991b1b]'
                            : 'bg-[#fffbeb] border-[#14110f]/60'
                        }`}
                      >
                        <div className="text-[10px] font-black uppercase tracking-widest text-[#991b1b]">
                          Criminal
                        </div>
                        <div className="text-sm font-black mt-0.5">Perform the Crime</div>
                        <p className="text-xs text-[#44403c] mt-1">
                          Pick a crime plan and alter 3 items before the 20s clock runs out.
                        </p>
                      </button>
                    </div>

                    {selectedRole === 'criminal' && (
                      <div className="grid grid-cols-3 gap-2">
                        {CRIME_PLANS.map((plan) => (
                          <button
                            key={plan.id}
                            onClick={() => setCrimePlanId(plan.id)}
                            className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                              crimePlanId === plan.id
                                ? 'bg-[#fde047] border-[#14110f]'
                                : 'bg-[#fffbeb] border-[#14110f]/40'
                            }`}
                          >
                            <div className="text-xs font-black">{plan.title}</div>
                            <div className="text-[10px] text-[#44403c] mt-0.5">
                              {plan.detail}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        onClick={() => setActiveSheet('case-picker')}
                        className="px-3.5 py-2 rounded-xl bg-[#fffbeb] hover:bg-[#fef3c7] text-[#14110f] border-2 border-[#14110f] text-xs font-black cursor-pointer"
                      >
                        {selectedRole === 'detective' ? 'Pick Case →' : 'Pick Scene →'}
                      </button>

                      <button
                        onClick={() => launchGameplay(selectedRole, caseData)}
                        className="px-4 py-2 rounded-xl bg-[#14110f] hover:bg-[#292524] text-[#fef3c7] text-xs font-black uppercase tracking-wider cursor-pointer"
                      >
                        Start {selectedRole === 'detective' ? 'Investigation' : 'Crime'}
                      </button>
                    </div>
                  </div>
                )}

                {activeSheet === 'case-picker' && (
                  <div className="space-y-2.5">
                    {availableCases.map((item) => {
                      const isPicked = item.id === caseData.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleSelectCase(item)}
                          className={`w-full text-left p-3 rounded-xl border-2 transition cursor-pointer ${
                            isPicked
                              ? 'bg-[#fde047] border-[#14110f]'
                              : 'bg-[#fffbeb] border-[#14110f]/50 hover:border-[#14110f]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-[#14110f]">
                              {item.title}
                            </span>
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#14110f] text-[#fef3c7]">
                              {isPicked ? 'Selected' : 'Choose'}
                            </span>
                          </div>
                          <p className="text-xs text-[#44403c] mt-1">{item.subtitle}</p>
                        </button>
                      );
                    })}

                    <button
                      onClick={() => launchGameplay(selectedRole, caseData)}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#991b1b] hover:bg-[#7f1d1d] text-white border-2 border-[#14110f] text-xs font-black uppercase tracking-wider cursor-pointer"
                    >
                      Enter {caseData.title} as{' '}
                      {selectedRole === 'detective' ? 'Detective' : 'Criminal'}
                    </button>
                  </div>
                )}

                {activeSheet === 'how-to-play' && (
                  <div className="space-y-2.5 text-xs text-[#292524] leading-relaxed">
                    <p>
                      <strong className="text-[#1d4ed8]">Detective:</strong> Choose a case, inspect
                      objects on the corkboard &amp; desk, use the 3 clues, and accuse 3 tampered
                      props in 2 guesses.
                    </p>
                    <p>
                      <strong className="text-[#991b1b]">Criminal:</strong> Choose a crime scene and
                      plan, then alter 3 objects before the 20-second clock runs out.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // RESULT / END SCREEN
  if (mode === 'end') {
    return (
      <EndCard
        caseTitle={caseData.title}
        solveResult={solveResult}
        playedRole={selectedRole}
        hasStaged={hasStaged}
        myRoomStats={myRoomStats}
        onChooseRole={(role) => launchGameplay(role, caseData)}
        onRaidCommunity={() => launchGameplay('detective', caseData, communityRoom)}
        hasCommunityRoom={Boolean(communityRoom)}
      />
    );
  }

  const activePlanTitle =
    CRIME_PLANS.find((p) => p.id === crimePlanId)?.title ?? 'Cover-Up';

  return (
    <div className="h-full w-full flex flex-col justify-between p-3 gap-2 max-w-4xl mx-auto bg-[#18110c]">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between bg-[#f5e8c7] text-[#14110f] border-2 border-[#14110f] rounded-xl px-3.5 py-2 gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border border-[#14110f] ${
                mode === 'detective'
                  ? 'bg-[#dbeafe] text-[#1e3a8a]'
                  : 'bg-[#fee2e2] text-[#991b1b]'
              }`}
            >
              {mode === 'detective'
                ? `Detective • ${activeAuthor}`
                : `Criminal • ${activePlanTitle}`}
            </span>
            <span className="text-[11px] font-bold text-[#57534e] truncate hidden sm:inline">
              {caseData.title}
            </span>
          </div>
          <p className="text-xs font-extrabold text-[#14110f] truncate mt-0.5">
            {mode === 'detective'
              ? 'Identify the 3 tampered items and submit your accusation'
              : 'Tamper with 3 items before the 20s getaway clock expires'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-xs font-black">
          <button
            onClick={() => {
              setActiveSheet('none');
              setMode('splash');
            }}
            className="px-2.5 py-1 rounded-lg bg-[#fffbeb] hover:bg-[#fde68a] text-[#14110f] border border-[#14110f] transition cursor-pointer"
          >
            Menu
          </button>

          {mode === 'detective' ? (
            <span className="px-2.5 py-1 rounded-lg bg-[#14110f] text-[#fef3c7]">
              Guesses: {attemptsLeft}
            </span>
          ) : (
            <span
              className={`px-2.5 py-1 rounded-lg border border-[#14110f] ${
                timeLeft <= 5 ? 'bg-[#dc2626] text-white' : 'bg-[#fde047] text-[#14110f]'
              }`}
            >
              {timeLeft}s
            </span>
          )}
        </div>
      </div>

      {/* Pinned Clues Strip */}
      {mode === 'detective' && activeRoomId === 'official' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px] leading-snug">
          {caseData.clues.map((clue, idx) => (
            <div
              key={idx}
              className="bg-[#fffbeb] text-[#14110f] border border-[#14110f] rounded-lg px-2.5 py-1.5 font-medium"
            >
              <span className="text-[#991b1b] font-black mr-1">Clue #{idx + 1}:</span>
              {clue}
            </div>
          ))}
        </div>
      )}

      {/* Selected Slots Bar */}
      <div className="flex items-center justify-between bg-[#261b12] text-[#f5e8c7] border border-[#5c3824] rounded-xl px-3 py-1.5 text-xs gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[#d6c7a8] font-bold shrink-0">
            {mode === 'detective' ? 'Accused' : 'Tampered'} ({selectedIds.length}/3)
          </span>
          {selectedIds.length > 0 && (
            <button
              onClick={() => setSelectedIds([])}
              className="text-[11px] font-extrabold text-[#fde047] hover:underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {[0, 1, 2].map((slot) => {
            const prop = caseData.props.find((p) => p.id === selectedIds[slot]);
            return (
              <span
                key={slot}
                className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                  prop
                    ? 'bg-[#0284c7] text-white border-[#fef3c7]'
                    : 'bg-[#18110c] text-[#a8a29e] border-[#44403c]'
                }`}
              >
                {prop ? `${slot + 1}. ${prop.label}` : `Slot ${slot + 1}`}
              </span>
            );
          })}
        </div>
      </div>

      {/* Corkboard & Desk Crime Scene */}
      <div className="flex-1 min-h-0">
        <RoomBoard
          propsList={caseData.props}
          selectedIds={selectedIds}
          tamperedIds={mode === 'criminal' ? selectedIds : activeTamperedIds}
          revealTampered={mode === 'criminal'}
          inspectedId={inspectedProp?.id ?? null}
          onToggleProp={toggleProp}
          onInspectProp={handleInspectProp}
        />
      </div>

      {/* Bottom Inspector & Submit */}
      <div className="flex items-center justify-between bg-[#f5e8c7] text-[#14110f] border-2 border-[#14110f] rounded-xl px-3.5 py-2 gap-3">
        <div className="text-xs font-bold text-[#14110f] line-clamp-2">{statusMessage}</div>

        {mode === 'detective' ? (
          <button
            onClick={handleAccuse}
            disabled={selectedIds.length !== 3 || submitting}
            className="px-4 py-2 rounded-lg text-xs font-black bg-[#1d4ed8] hover:bg-[#1e40af] disabled:opacity-40 text-white border border-[#14110f] transition shrink-0 cursor-pointer"
          >
            {submitting ? 'Checking...' : `Accuse (${selectedIds.length}/3)`}
          </button>
        ) : (
          <button
            onClick={commitCrime}
            disabled={selectedIds.length !== 3 || submitting}
            className="px-4 py-2 rounded-lg text-xs font-black bg-[#991b1b] hover:bg-[#7f1d1d] disabled:opacity-40 text-white border border-[#14110f] transition shrink-0 cursor-pointer"
          >
            {submitting ? 'Filing...' : `Lock Crime (${selectedIds.length}/3)`}
          </button>
        )}
      </div>
    </div>
  );
}
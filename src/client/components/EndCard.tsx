import React, { useState } from 'react';
import { SolveResponse } from '../../shared/types';

interface EndCardProps {
  caseTitle: string;
  solveResult: SolveResponse | null;
  playedRole: 'detective' | 'criminal';
  hasStaged: boolean;
  myRoomStats: { fooledCount: number; caughtCount: number };
  onChooseRole: (role: 'detective' | 'criminal') => void;
  onRaidCommunity: () => void;
  hasCommunityRoom: boolean;
}

export const EndCard: React.FC<EndCardProps> = ({
  caseTitle,
  solveResult,
  playedRole,
  hasStaged,
  myRoomStats,
  onChooseRole,
  onRaidCommunity,
  hasCommunityRoom,
}) => {
  const [copied, setCopied] = useState(false);

  const fooled = Math.max(0, Number(myRoomStats?.fooledCount ?? 0));
  const caught = Math.max(0, Number(myRoomStats?.caughtCount ?? 0));
  const totalRaids = fooled + caught;
  const deceptionRate =
    totalRaids > 0 ? Math.round((fooled / totalRaids) * 100) : null;

  const matchedCount = Math.min(3, Math.max(0, Number(solveResult?.matchedCount ?? 0)));
  const streak = Math.max(0, Number(solveResult?.streak ?? 0));
  const roomAuthor =
    solveResult?.roomAuthor ??
    (playedRole === 'criminal' ? 'Your Staged Case' : 'Official Case');

  const isCriminalStaged = playedRole === 'criminal' && !solveResult;
  const isSolved = Boolean(solveResult?.won);

  const stampText = isCriminalStaged
    ? 'CRIME STAGED'
    : isSolved
    ? 'CASE CLOSED'
    : 'UNSOLVED';

  const headline = isCriminalStaged
    ? 'Cover-Up Filed in Dossier'
    : `${matchedCount} of 3 Altered Props Caught`;

  const slots = Array.from({ length: 3 }).map((_, idx) => idx < matchedCount);

  const shareText = `ALIBI CASE FILE — ${caseTitle}\n${
    solveResult
      ? `${slots.map((hit) => (hit ? '[MATCH]' : '[MISS]')).join(' ')} (${matchedCount}/3)\n`
      : 'Crime Staged\n'
  }Streak: ${streak}d${deceptionRate !== null ? ` | Deception: ${deceptionRate}%` : ''}`;

  const handleCopy = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
    } catch {
      // Sandboxed frame fallback
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="h-full w-full flex items-center justify-center p-4 bg-[#18110c]">
      <div className="w-full max-w-md bg-[#f5e8c7] text-[#14110f] border-2 border-[#14110f] rounded-2xl p-6 shadow-2xl space-y-5 relative">
        {/* Stamp Header */}
        <div className="text-center space-y-1.5">
          <span
            className={`inline-block px-3 py-1 rounded border-2 text-[11px] font-black uppercase tracking-widest -rotate-1 ${
              isSolved || isCriminalStaged
                ? 'border-emerald-800 text-emerald-900 bg-emerald-200/80'
                : 'border-[#991b1b] text-[#991b1b] bg-red-200/70'
            }`}
          >
            {stampText}
          </span>
          <h2 className="text-2xl font-black tracking-tight text-[#14110f]">{headline}</h2>
          <p className="text-xs text-[#44403c] font-semibold">
            {caseTitle} • <span className="underline">{roomAuthor}</span>
          </p>
        </div>

        {/* Evidence Slip */}
        <div className="bg-[#fffbeb] border-2 border-[#14110f] rounded-xl p-4 space-y-3">
          {solveResult && (
            <div className="grid grid-cols-3 gap-2">
              {slots.map((hit, idx) => (
                <div
                  key={idx}
                  className={`py-2 px-2 rounded-lg text-center text-xs font-black border ${
                    hit
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-700'
                      : 'bg-red-100 text-red-900 border-red-700'
                  }`}
                >
                  Pick {idx + 1}: {hit ? 'Hit' : 'Miss'}
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="bg-[#f5e8c7] border border-[#14110f] rounded-lg py-2 px-3">
              <div className="text-[10px] uppercase tracking-wider text-[#57534e] font-black">
                Case Streak
              </div>
              <div className="text-base font-black text-[#991b1b] mt-0.5">{streak} Days</div>
            </div>
            <div className="bg-[#f5e8c7] border border-[#14110f] rounded-lg py-2 px-3">
              <div className="text-[10px] uppercase tracking-wider text-[#57534e] font-black">
                Deception
              </div>
              <div className="text-base font-black text-[#1e3a8a] mt-0.5">
                {deceptionRate !== null
                  ? `${deceptionRate}%`
                  : hasStaged
                  ? 'Filed'
                  : 'Unstaged'}
              </div>
            </div>
          </div>
        </div>

        {/* Next Actions */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onChooseRole('detective')}
              className="py-2.5 px-3 rounded-xl font-black text-xs bg-[#1d4ed8] hover:bg-[#1e40af] text-white border-2 border-[#14110f] transition cursor-pointer"
            >
              Play Detective
            </button>
            <button
              onClick={() => onChooseRole('criminal')}
              className="py-2.5 px-3 rounded-xl font-black text-xs bg-[#b45309] hover:bg-[#92400e] text-white border-2 border-[#14110f] transition cursor-pointer"
            >
              Play Criminal
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleCopy}
              className="py-2.5 px-3 rounded-xl font-extrabold text-xs bg-[#fef3c7] hover:bg-[#fde68a] text-[#14110f] border-2 border-[#14110f] transition cursor-pointer"
            >
              {copied ? 'Copied File!' : 'Copy Report'}
            </button>

            <button
              onClick={onRaidCommunity}
              disabled={!hasCommunityRoom}
              className="py-2.5 px-3 rounded-xl font-extrabold text-xs bg-[#991b1b] hover:bg-[#7f1d1d] disabled:opacity-40 text-white border-2 border-[#14110f] transition cursor-pointer"
            >
              Raid Staged Room
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

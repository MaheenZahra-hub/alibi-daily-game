export interface RoomProp {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shape: 'rect' | 'circle' | 'polygon';
  normalColor: string;
  tamperedColor: string;
  normalNote: string;
  tamperedNote: string;
  tamperTransform: string;
}

export interface CrimeCase {
  id: string;
  dayNumber: number;
  title: string;
  subtitle: string;
  clues: [string, string, string];
  officialTamperedIds: [string, string, string];
  props: RoomProp[];
}

export interface StagedRoom {
  roomId: string;
  caseId: string;
  author: string;
  tamperedIds: [string, string, string];
  fooledCount: number;
  caughtCount: number;
}

export interface DailyStateResponse {
  username: string;
  caseData: CrimeCase;
  alreadySolvedToday: boolean;
  previousScore: number | null;
  streak: number;
  myRoomStats: {
    hasStaged: boolean;
    fooledCount: number;
    caughtCount: number;
  };
  communityRoom: StagedRoom | null;
}

export interface SolveRequest {
  caseId: string;
  roomId: string; // 'official' or community roomId
  selectedIds: string[];
}

export interface SolveResponse {
  correctIds: string[];
  matchedCount: number;
  won: boolean;
  streak: number;
  roomAuthor: string;
}

export interface StageRequest {
  caseId: string;
  tamperedIds: [string, string, string];
}

export interface StageResponse {
  ok: boolean;
  roomId: string;
}

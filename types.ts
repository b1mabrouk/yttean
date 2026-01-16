
export interface SrtSegment {
  id: number;
  startTime: string;
  endTime: string;
  text: string;
}

export enum ProcessingStep {
  IDLE = 'IDLE',
  EXTRACTING = 'EXTRACTING',
  TRANSCRIBING = 'TRANSCRIBING',
  TRANSLATING = 'TRANSLATING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface ProcessingState {
  step: ProcessingStep;
  progress: number;
  message: string;
  originalResult?: string;
  translatedResult?: string;
  error?: string;
}

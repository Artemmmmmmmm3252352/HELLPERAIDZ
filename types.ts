
export interface MathSolution {
  problemType: 'Algebra' | 'Geometry' | 'Other';
  solution: string;
  explanation: string;
  steps: string[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface AudioState {
  isRecording: boolean;
  isPlaying: boolean;
  transcription: string;
}

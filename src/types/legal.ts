export type RiskLevel = 'Bajo' | 'Medio' | 'Alto';

export interface RedAlert {
  severity: 'alta' | 'media';
  title: string;
  exactQuote: string;
  plainExplanation: string;
  impact: string;
}

export interface LegalAnalysis {
  documentType: string;
  riskThermometer: {
    level: RiskLevel;
    score: number;
    summary: string;
  };
  redAlerts: RedAlert[];
  plainSpanish: {
    userObligations: string[];
    cancellationRules: string;
    safePoints: string[];
  };
  responseShield: {
    subject: string;
    toneLabel: string;
    message: string;
  };
}

export interface UploadedFileData {
  name: string;
  mimeType: string;
  size: number;
  data: string;
  previewUrl?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  updatedClaimMessage?: string;
}

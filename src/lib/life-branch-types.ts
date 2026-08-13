export type LifeBranchStatus =
  | "draft"
  | "questions_generated"
  | "past_persona_generated"
  | "persona_confirmed"
  | "world_created";

export type LifeBranchOption = {
  id: string;
  title: string;
  description?: string;
};

export type LifeBranchQuestion = {
  id: string;
  question: string;
  reason: string;
  answerType: "text" | "single_choice" | "multi_choice";
  choices?: string[];
  answer?: string;
};

export type PastPersonaTrait = {
  trait: string;
  level: string;
  confidence: "high" | "medium" | "low";
  evidence: string[];
};

export type PastPersona = {
  summary: string;
  lifeStage: string;
  confirmedFacts: string[];
  pastTraits: PastPersonaTrait[];
  coreNeeds: string[];
  importantRelationships: string[];
  environment: string[];
  decisionStyle: string;
  mainFear: string;
  mainDesire: string;
  constraints: string[];
  unknownAreas: string[];
};

export type StableBranchTrait = {
  trait: string;
  confidence: "high" | "medium" | "low";
  evidence: string[];
};

export type BranchBasePersona = {
  branchDate: string;
  ageAtBranch?: number;
  identityAtBranch: {
    lifeStage: string;
    environment: string[];
    importantRelationships: string[];
    resources: string[];
    constraints: string[];
  };
  confirmedTraits: string[];
  stableTraits: StableBranchTrait[];
  pastSpecificTraits: string[];
  coreNeeds: string[];
  decisionPattern: string;
  mainFear: string;
  mainDesire: string;
  futureInformationBlacklist: string[];
  unknownAreas: string[];
};

export type UserValidatedPastPersona = {
  summary: string;
  coreStates: string[];
  unknownAreas: string[];
  validatedAt: string;
};

export type InitialWorldState = {
  location: string;
  educationOrCareer: string;
  familyState: string;
  relationshipState: string;
  financialState: string;
  socialState: string;
  emotionalState: string;
  primaryGoal: string;
  primaryConflict: string;
  unresolvedQuestions: string[];
};

export type LifeBranchEvent = {
  id: string;
  date: string;
  title: string;
  description: string;
  dimensions: string[];
};

export type LifeBranch = {
  id: string;
  userId: string;
  branchDate: string;
  ageAtBranch?: number;
  decision: {
    title: string;
    context: string;
    importance?: string;
  };
  options: LifeBranchOption[];
  realChoiceId: string;
  parallelChoiceId: string;
  questions: LifeBranchQuestion[];
  pastPersona?: PastPersona;
  branchBasePersona?: BranchBasePersona;
  userValidatedPastPersona?: UserValidatedPastPersona;
  initialWorldState?: InitialWorldState;
  openingNarrative?: string;
  events?: LifeBranchEvent[];
  status: LifeBranchStatus;
  createdAt: string;
  updatedAt: string;
};

export type LifeBranchesStore = {
  branches: LifeBranch[];
};


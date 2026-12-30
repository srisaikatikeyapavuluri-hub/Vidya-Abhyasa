import type { Timestamp } from 'firebase/firestore';

export type PathId = 'research' | 'startups' | 'freelancing' | 'practical-skills';

export type EntryStatus = 'draft' | 'completed';

export interface ExplorationPath {
  id: PathId;
  title: string;
  shortLabel: string;
  summary: string;
  collegeContext: string;
  considerations: string[];
  disciplines: string[];
}

export interface ExampleActivity {
  id: string;
  pathId: PathId;
  number: number;
  title: string;
  namedSkill: string;
  estimatedMinutesLabel: string;
  toolsNeeded: string;
  whatYouWillTry: string;
  steps: string[];
  whatToFinish: string;
  importantNote?: string;
}

export interface ReflectionFields {
  whatITried: string;
  whatFeltClearOrTricky: string;
  nextCuriosity: string;
}

export interface ReflectionEntry extends ReflectionFields {
  id: string;
  userId: string;
  pathId: PathId;
  pathTitleSnapshot: string;
  activityId: string;
  activityTitleSnapshot: string;
  status: EntryStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type ProfilePathInterest =
  | 'research'
  | 'startups'
  | 'freelancing'
  | 'practical-skills'
  | 'content-creation';

export type WeeklyTimeOption =
  | ''
  | 'under-1-hour'
  | '1-2-hours'
  | '3-4-hours'
  | '5-plus-hours'
  | 'varies';

export type YearOfStudyOption =
  | '1st year'
  | '2nd year'
  | '3rd year'
  | '4th year'
  | '5th year / dual degree'
  | 'Postgraduate'
  | 'Recent graduate'
  | 'Other';

export interface StudentProfileFields {
  displayName: string;
  phoneNumber: string;
  courseOrDegree: string;
  disciplineOrBranch: string;
  yearOfStudy: YearOfStudyOption | '';
  curiousTopics: string;
  selectedPaths: ProfilePathInterest[];
  weeklyTime: WeeklyTimeOption;
}

export interface StudentProfile extends Omit<StudentProfileFields, 'yearOfStudy'> {
  userId: string;
  yearOfStudy: YearOfStudyOption;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type ActivityTypeOption =
  | 'reading-and-summarizing'
  | 'building-small-prototypes'
  | 'analyzing-data-or-patterns'
  | 'talking-to-users'
  | 'writing-and-explaining'
  | 'visual-design-or-media'
  | 'scoping-small-projects'
  | 'comparing-tools-and-methods';

export type StartingStyleOption =
  | ''
  | 'small-example-first'
  | 'overview-first'
  | 'experiment-directly'
  | 'discuss-first'
  | 'depends-on-task';

export type LearningEasierOption =
  | 'clear-steps'
  | 'concrete-goal'
  | 'real-examples'
  | 'quiet-focused-block'
  | 'learning-with-others'
  | 'written-reference';

export type LearningHarderOption =
  | 'unclear-starting-point'
  | 'too-many-resources'
  | 'long-open-ended-tasks'
  | 'unfamiliar-tools'
  | 'tight-schedule'
  | 'working-alone-stuck';

export interface StudentQuestionnaireFields {
  topicsToExplore: string;
  activityTypesToTry: ActivityTypeOption[];
  startingStyle: StartingStyleOption;
  makesLearningEasier: LearningEasierOption[];
  makesLearningHarder: LearningHarderOption[];
  learningContextNote: string;
}

export interface StudentQuestionnaire extends StudentQuestionnaireFields {
  userId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type ResourceCostLabel = 'Free' | 'Paid' | 'Free tier / Paid options' | 'Unknown';

export type LearningResourceType = 'official-docs' | 'video-tutorial' | 'practice-platform';

export type ResourcePlanStatus = 'planned' | 'used';

export interface LearningResource {
  id: string;
  pathId?: PathId;
  activityIds: string[];
  resourceType: LearningResourceType;
  title: string;
  platform: string;
  helpsLearn: string;
  cost: ResourceCostLabel;
  costNote?: string;
  url: string;
  lastVerifiedDate: string;
  isThirdParty?: boolean;
}

export interface SavedResourceRecord {
  userId: string;
  resourceId: string;
  pathId: PathId;
  activityId: string;
  status: ResourcePlanStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type CustomTopicExploreStatus = 'considering' | 'chosen' | 'unsure';

export type FirstActivityChoice = 'none' | 'try' | 'skip';

export type GuideBasis = 'source-backed' | 'general';

export interface SkillGuideSource {
  name: string;
  url: string;
  verifiedAt: string;
}

export interface SkillGuideActivity {
  title: string;
  description: string;
  estimatedTime: string;
  basis: GuideBasis;
  sourceName?: string;
  sourceUrl?: string;
}

export interface SkillGuideToolItem {
  name: string;
  note: string;
  basis: GuideBasis;
  sourceName?: string;
  sourceUrl?: string;
}

export interface SkillGuidePlanStep {
  step: string;
  detail: string;
  basis: GuideBasis;
  sourceName?: string;
  sourceUrl?: string;
}

export interface SkillGuideResource {
  title: string;
  organization: string;
  url: string;
  whatItTeaches: string;
  sourceType: 'official-docs' | 'primary-org' | 'authoritative';
  costNote: string;
  verifiedAt: string;
}

export interface SkillStartingGuide {
  skillName: string;
  generatedAt: string;
  sourceStatus: 'verified-sources' | 'no-reliable-sources';
  plainExplanation: string;
  beginnerActivities: SkillGuideActivity[];
  toolsAndPrerequisites: SkillGuideToolItem[];
  firstLearningPlan: SkillGuidePlanStep[];
  resources: SkillGuideResource[];
  sources: SkillGuideSource[];
  limitationsNote: string;
}

export interface CustomTopicFields {
  title: string;
  learningGoal: string;
  exploreStatus: CustomTopicExploreStatus;
  guide?: SkillStartingGuide | null;
  firstActivityChoice?: FirstActivityChoice;
}

export interface CustomTopic extends CustomTopicFields {
  id: string;
  userId: string;
  guide: SkillStartingGuide | null;
  firstActivityChoice: FirstActivityChoice;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type CheckInSkillType = 'path' | 'activity' | 'custom-topic' | 'catalog-topic';

export type CheckInLearningFeeling =
  | 'curious'
  | 'interested'
  | 'focused'
  | 'bored'
  | 'frustrated'
  | 'overwhelmed'
  | 'satisfied';

export type CheckInNextDirection = 'continue' | 'change-approach' | 'pause' | 'explore-else';

export interface CheckInSkillTarget {
  skillKey: string;
  skillType: CheckInSkillType;
  skillId: string;
  title: string;
  subtitle: string;
  isInActiveLearnings?: boolean;
  checklistStatus?: ExplorationChecklistStatus;
}

export interface SkillCheckInFields {
  checkInDate: string;
  whatTried: string;
  whatLearned: string;
  learningFeelings: CheckInLearningFeeling[];
  feelingNote: string;
  difficultiesNote: string;
  nextDirection: CheckInNextDirection;
  nextStepPlan: string;
}

export interface SkillCheckIn extends SkillCheckInFields {
  id: string;
  userId: string;
  skillKey: string;
  skillType: CheckInSkillType;
  skillId: string;
  skillTitleSnapshot: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type CatalogCategoryId =
  | 'core-ai-data-science'
  | 'core-cs-programming'
  | 'math-quantitative'
  | 'engineering-robotics-physics'
  | 'cybersecurity-power-systems'
  | 'bioinformatics-comp-science'
  | 'tools-languages-professional'
  | 'external-skills';

export type CatalogTopicOrigin = 'btech-syllabus' | 'external-skill';

export type CatalogTopicLevel = 'core-foundational' | 'advanced' | 'specialized';

export type CatalogTopicReviewStatus = 'reviewed' | 'needs-review';

export interface CatalogCategory {
  id: CatalogCategoryId;
  order: number;
  title: string;
  shortTitle: string;
  origin: CatalogTopicOrigin;
  description: string;
}

export interface SharedCatalogTopic {
  id: string;
  name: string;
  categoryId: CatalogCategoryId;
  origin: CatalogTopicOrigin;
  level: CatalogTopicLevel;
  description: string;
  descriptionReviewStatus: CatalogTopicReviewStatus;
  resourcesReviewStatus: CatalogTopicReviewStatus;
  relatedTopicIds: string[];
  verifiedResourceIds: string[];
}

export type SkillTrackingStatus = 'active' | 'paused';

export interface TrackedSkillRecord {
  id: string;
  userId: string;
  skillKey: string;
  skillType: CheckInSkillType;
  skillId: string;
  skillTitleSnapshot: string;
  trackingStatus: SkillTrackingStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type ProfileLinkPlatform = 'linkedin' | 'x' | 'instagram' | 'other';

export type ProfileLinkVisibility = 'private' | 'signed-in';

export interface ProfileLinkFields {
  platform: ProfileLinkPlatform;
  label: string;
  url: string;
  visibility: ProfileLinkVisibility;
}

export interface ProfileLinkRecord extends ProfileLinkFields {
  id: string;
  userId: string;
  linkId: ProfileLinkPlatform;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type ExplorationChecklistTopicType = 'catalog-topic' | 'custom-topic';

export type ExplorationChecklistStatus = 'exploring' | 'paused' | 'finished';

export interface ExplorationChecklistFields {
  chosenTitle: string;
  status: ExplorationChecklistStatus;
}

export interface ExplorationChecklistItem {
  id: string;
  itemId: string;
  userId: string;
  topicType: ExplorationChecklistTopicType;
  topicId: string;
  topicKey: string;
  chosenTitle: string;
  dateAdded: string;
  status: ExplorationChecklistStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type PatternActionType =
  | 'continue'
  | 'try-different-method'
  | 'attempt-related-task'
  | 'pause'
  | 'explore-another-skill';

export interface PatternEvidenceCitation {
  checkInId: string;
  checkInDate: string;
  skillKey: string;
  skillTitle: string;
  quoteOrDetail: string;
}

export type PatternSourceType = 'profile' | 'questionnaire' | 'active-learning' | 'check-in';

export interface PatternSourceAnswer {
  sourceType: PatternSourceType;
  label: string;
  detail: string;
  checkInId?: string;
  checkInDate?: string;
  skillKey?: string;
  skillTitle?: string;
}

export type PerspectiveAlignment = 'consistent' | 'possibly-changing' | 'not-enough-evidence';

export interface PerspectiveComparisonItem {
  id: string;
  alignment: PerspectiveAlignment;
  alignmentLabel: string;
  topicOrArea: string;
  whatStudentExplicitlySaid: string;
  tentativeObservation: string;
  possibleNextExperiment: string;
  sourceAnswers: PatternSourceAnswer[];
}

export interface ObservationFeedback {
  status: 'dismissed' | 'corrected';
  note?: string;
}

export interface ActiveSkillPatternSummary {
  skillKey: string;
  skillTitle: string;
  sourceLabel: string;
  observedFacts: {
    checkInCount: number;
    dateSpan: string;
    reportedInterest: string;
    feelingsDuringLearning: string;
    workAttemptedSummary: string;
    strugglesReported: string;
    effortAndPacing: string;
  };
  patternInterpretation: string;
  evidence: PatternEvidenceCitation[];
}

export interface NextStepSuggestion {
  id: string;
  actionType: PatternActionType;
  actionLabel: string;
  targetSkillTitle: string;
  suggestion: string;
  whyFromHistory: string;
  evidence: PatternEvidenceCitation[];
}

export interface ClarifyEntryNotice {
  checkInId: string;
  checkInDate: string;
  skillKey: string;
  skillTitle: string;
  reason: string;
}

export interface LearningPatternReview {
  status: 'insufficient-history' | 'first-observation' | 'ready';
  generatedAt: string;
  headline: string;
  trendCautionNote?: string;
  insufficientHistoryReason?: string;
  requestedMoreCheckInsPrompt?: string;
  missingContextNotes?: string[];
  startingPerspectiveSummary?: {
    explicitlySaid: string;
    sourceLabels: string[];
    missingNote?: string;
  };
  perspectiveComparisons?: PerspectiveComparisonItem[];
  dataScopeSummary: {
    usableCheckInsCount: number;
    flaggedLowQualityCount: number;
    activeLearningsCount: number;
    analyzedSkillCount: number;
    usedProfile: boolean;
    usedInterests: boolean;
  };
  skillPatterns: ActiveSkillPatternSummary[];
  alternativeExplanations: string[];
  nextStepSuggestions: NextStepSuggestion[];
  entriesNeedingClarification: ClarifyEntryNotice[];
  cautionBoundariesNote: string;
}

export type PatternReviewDecision = 'none' | 'accepted' | 'ignored' | 'corrected';

export type AppView =
  | { page: 'exploration' }
  | { page: 'home' }
  | { page: 'active-learnings' }
  | { page: 'paths'; pathFilter?: PathId | 'all' }
  | { page: 'path'; pathId: string }
  | { page: 'catalog-topic'; catalogTopicId: string; scrollToResources?: boolean }
  | { page: 'topic'; topicId: string; scrollToResources?: boolean }
  | { page: 'activity'; activityId: string }
  | { page: 'check-ins'; skillKey?: string }
  | { page: 'history'; skillKey?: string }
  | { page: 'patterns' }
  | { page: 'journal' }
  | { page: 'entry'; entryId: string }
  | { page: 'login'; returnTo?: AppView }
  | { page: 'signup'; returnTo?: AppView }
  | { page: 'profile-setup'; isNewAccount?: boolean; returnTo?: AppView }
  | { page: 'questionnaire'; fromProfileSetup?: boolean }
  | { page: 'suggestions' }
  | { page: 'signin'; returnTo?: AppView; pendingActivityId?: string }
  | { page: 'account' }
  | { page: 'how-it-works' };


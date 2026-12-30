import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { AccountView } from './components/AccountView';
import { ActiveLearningsView } from './components/ActiveLearningsView';
import { ActivityView } from './components/ActivityView';
import { AuthView } from './components/AuthView';
import { CatalogTopicDetailView } from './components/CatalogTopicDetailView';
import { CheckInsView } from './components/CheckInsView';
import { CustomTopicDetailView } from './components/CustomTopicDetailView';
import { EntryView } from './components/EntryView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExplorationView } from './components/ExplorationView';
import { HowItWorksView } from './components/HowItWorksView';
import { JournalView } from './components/JournalView';
import { LearningHistoryView } from './components/LearningHistoryView';
import { LearningPatternsView } from './components/LearningPatternsView';
import { PathDetailView, PathsIndexView } from './components/PathsView';
import { ProfileSetupView } from './components/ProfileSetupView';
import { QuestionnaireView } from './components/QuestionnaireView';
import { SuggestionsView } from './components/SuggestionsView';
import { WorkspaceNav } from './components/WorkspaceNav';
import { PRODUCT_SUBTITLE, WORKING_TITLE } from './data/catalog';
import {
  createStudentCheckIn,
  deleteStudentCheckIn,
  getStudentCheckIns,
  updateStudentCheckIn,
} from './lib/checkIns';
import {
  deleteStudentCustomTopic,
  getStudentCustomTopics,
  updateStudentCustomTopic,
} from './lib/customTopics';
import { deleteSingleEntry, listUserEntries, saveActivityEntry } from './lib/entries';
import {
  addTopicToExplorationChecklist,
  getUserExplorationChecklist,
  removeExplorationChecklistItem,
  updateExplorationChecklistItem,
} from './lib/explorationChecklist';
import { auth, testConnection } from './lib/firebase';
import {
  buildLearningPatternRequestPayload,
  clearAllPatternReviewStates,
  readSavedPatternReviewState,
  requestLearningPatternReview,
  savePatternReviewState,
} from './lib/learningPatterns';
import {
  getSavedResourceStatuses,
  removeResourceStatus,
  saveResourceStatus,
  type SavedResourcesMap,
} from './lib/learningResources';
import { getAccountDisplayLabel, getStudentProfile } from './lib/profile';
import { getOwnProfileLinks } from './lib/profileLinks';
import { getStudentQuestionnaire } from './lib/questionnaire';
import { hashToView, viewToHash } from './lib/routing';
import { clearAllSuggestionChoices } from './lib/suggestions';
import {
  getStudentTrackedSkills,
  setStudentSkillTrackingStatus,
  type TrackedSkillsMap,
} from './lib/trackedSkills';
import { clearAllSessionDrafts, parseFriendlyError } from './lib/validation';
import {
  dismissWelcomeGuide,
  isWelcomeGuidePending,
  markWelcomeGuidePending,
} from './lib/welcomeGuide';
import type {
  AppView,
  CheckInSkillTarget,
  CustomTopic,
  CustomTopicFields,
  EntryStatus,
  ExampleActivity,
  ExplorationChecklistItem,
  ExplorationChecklistStatus,
  ExplorationChecklistTopicType,
  ExplorationPath,
  LearningPatternReview,
  LearningResource,
  ObservationFeedback,
  PatternReviewDecision,
  ProfileLinkRecord,
  ReflectionEntry,
  ReflectionFields,
  ResourcePlanStatus,
  SkillCheckIn,
  SkillCheckInFields,
  SkillTrackingStatus,
  StudentProfile,
  StudentQuestionnaire,
} from './types';

function AppContent() {
  const [view, setView] = useState<AppView>(() => hashToView(window.location.hash));
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [, setAuthRefreshVersion] = useState(0);

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileLoadError, setProfileLoadError] = useState<string | null>(null);

  const [questionnaire, setQuestionnaire] = useState<StudentQuestionnaire | null>(null);
  const [questionnaireLoading, setQuestionnaireLoading] = useState(false);
  const [questionnaireLoadError, setQuestionnaireLoadError] = useState<string | null>(null);

  const [savedResources, setSavedResources] = useState<SavedResourcesMap>({});
  const [savedResourcesLoading, setSavedResourcesLoading] = useState(false);
  const [savedResourcesError, setSavedResourcesError] = useState<string | null>(null);

  const [customTopics, setCustomTopics] = useState<CustomTopic[]>([]);
  const [customTopicsLoading, setCustomTopicsLoading] = useState(false);
  const [customTopicsError, setCustomTopicsError] = useState<string | null>(null);

  const [checkIns, setCheckIns] = useState<SkillCheckIn[]>([]);
  const [checkInsLoading, setCheckInsLoading] = useState(false);
  const [checkInsError, setCheckInsError] = useState<string | null>(null);

  const [entries, setEntries] = useState<ReflectionEntry[]>([]);
  const [entriesLoading, setEntriesLoading] = useState(false);
  const [entriesError, setEntriesError] = useState<string | null>(null);

  const [trackedSkills, setTrackedSkills] = useState<TrackedSkillsMap>({});
  const [trackedSkillsLoading, setTrackedSkillsLoading] = useState(false);
  const [trackedSkillsError, setTrackedSkillsError] = useState<string | null>(null);

  const [profileLinks, setProfileLinks] = useState<ProfileLinkRecord[]>([]);
  const [profileLinksLoading, setProfileLinksLoading] = useState(false);
  const [profileLinksError, setProfileLinksError] = useState<string | null>(null);

  const [checklistItems, setChecklistItems] = useState<ExplorationChecklistItem[]>([]);
  const [checklistLoading, setChecklistLoading] = useState(false);
  const [checklistError, setChecklistError] = useState<string | null>(null);

  const [patternReview, setPatternReview] = useState<LearningPatternReview | null>(null);
  const [patternReviewLoading, setPatternReviewLoading] = useState(false);
  const [patternReviewError, setPatternReviewError] = useState<string | null>(null);
  const [patternDecision, setPatternDecision] = useState<PatternReviewDecision>('none');
  const [patternCorrectionNote, setPatternCorrectionNote] = useState('');
  const [observationResponses, setObservationResponses] = useState<
    Record<string, ObservationFeedback>
  >({});

  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [showWelcomeGuide, setShowWelcomeGuide] = useState(false);

  const lastUidRef = useRef<string | null>(null);

  const resetUserScopedState = useCallback(() => {
    setProfile(null);
    setProfileLoading(false);
    setProfileLoadError(null);
    setQuestionnaire(null);
    setQuestionnaireLoading(false);
    setQuestionnaireLoadError(null);
    setSavedResources({});
    setSavedResourcesLoading(false);
    setSavedResourcesError(null);
    setCustomTopics([]);
    setCustomTopicsLoading(false);
    setCustomTopicsError(null);
    setCheckIns([]);
    setCheckInsLoading(false);
    setCheckInsError(null);
    setEntries([]);
    setEntriesLoading(false);
    setEntriesError(null);
    setTrackedSkills({});
    setTrackedSkillsLoading(false);
    setTrackedSkillsError(null);
    setProfileLinks([]);
    setProfileLinksLoading(false);
    setProfileLinksError(null);
    setChecklistItems([]);
    setChecklistLoading(false);
    setChecklistError(null);
    setPatternReview(null);
    setPatternReviewLoading(false);
    setPatternReviewError(null);
    setPatternDecision('none');
    setPatternCorrectionNote('');
    setObservationResponses({});
  }, []);

  // Verify initial Firestore connectivity on startup
  useEffect(() => {
    void testConnection();
  }, []);

  // Subscribe to Firebase Authentication readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      const prevUid = lastUidRef.current;
      const nextUid = nextUser?.uid ?? null;
      lastUidRef.current = nextUid;
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        resetUserScopedState();
        setShowWelcomeGuide(false);
      } else {
        if (prevUid !== nextUid) {
          resetUserScopedState();
        }
        setShowWelcomeGuide(isWelcomeGuidePending(nextUser.uid));
        const saved = readSavedPatternReviewState(nextUser.uid);
        setPatternReview(saved?.review ?? null);
        setPatternDecision(saved?.decision ?? 'none');
        setPatternCorrectionNote(saved?.correctionNote ?? '');
        setObservationResponses(saved?.observationResponses ?? {});
        setPatternReviewError(null);
        setPatternReviewLoading(false);
      }
    });
    return () => unsubscribe();
  }, [resetUserScopedState]);

  const loadProfile = useCallback(async (uid: string): Promise<StudentProfile | null> => {
    setProfileLoading(true);
    setProfileLoadError(null);
    try {
      const loaded = await getStudentProfile(uid);
      setProfile(loaded);
      return loaded;
    } catch (error) {
      setProfileLoadError(
        parseFriendlyError(
          error,
          'Could not load your saved profile right now. Check your connection and retry.',
        ),
      );
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const loadQuestionnaire = useCallback(
    async (uid: string): Promise<StudentQuestionnaire | null> => {
      setQuestionnaireLoading(true);
      setQuestionnaireLoadError(null);
      try {
        const loaded = await getStudentQuestionnaire(uid);
        setQuestionnaire(loaded);
        return loaded;
      } catch (error) {
        setQuestionnaireLoadError(
          parseFriendlyError(
            error,
            'Could not load your saved questionnaire answers right now. Check your connection and retry.',
          ),
        );
        return null;
      } finally {
        setQuestionnaireLoading(false);
      }
    },
    [],
  );

  const loadSavedResources = useCallback(async (uid: string): Promise<SavedResourcesMap> => {
    setSavedResourcesLoading(true);
    setSavedResourcesError(null);
    try {
      const loaded = await getSavedResourceStatuses(uid);
      setSavedResources(loaded);
      return loaded;
    } catch (error) {
      setSavedResourcesError(
        parseFriendlyError(
          error,
          'Could not load your saved learning resources right now. Check your connection and retry.',
        ),
      );
      return {};
    } finally {
      setSavedResourcesLoading(false);
    }
  }, []);

  const handleSaveResourceStatus = useCallback(
    async (
      resource: LearningResource,
      status: ResourcePlanStatus,
      activityIdContext?: string,
    ): Promise<void> => {
      const currentUid = auth.currentUser?.uid;
      if (!currentUid) {
        throw new Error('Sign in first to save learning resources.');
      }
      const isExisting = Boolean(savedResources[resource.id]);
      try {
        const record = await saveResourceStatus(
          currentUid,
          resource,
          status,
          isExisting,
          activityIdContext,
        );
        setSavedResources((prev) => ({ ...prev, [record.resourceId]: record }));
      } catch (error) {
        throw new Error(
          parseFriendlyError(
            error,
            'Could not save this resource choice right now. Check your connection and try again.',
          ),
        );
      }
    },
    [savedResources],
  );

  const handleRemoveResourceStatus = useCallback(async (resourceId: string): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) {
      throw new Error('Sign in first to update saved learning resources.');
    }
    try {
      await removeResourceStatus(currentUid, resourceId);
      setSavedResources((prev) => {
        const next = { ...prev };
        delete next[resourceId];
        return next;
      });
    } catch (error) {
      throw new Error(
        parseFriendlyError(
          error,
          'Could not remove this saved resource right now. Check your connection and try again.',
        ),
      );
    }
  }, []);

  const loadCustomTopics = useCallback(async (uid: string): Promise<CustomTopic[]> => {
    setCustomTopicsLoading(true);
    setCustomTopicsError(null);
    try {
      const loaded = await getStudentCustomTopics(uid);
      setCustomTopics(loaded);
      return loaded;
    } catch (error) {
      setCustomTopicsError(
        parseFriendlyError(
          error,
          'Could not load your student-added topics right now. Check your connection and retry.',
        ),
      );
      return [];
    } finally {
      setCustomTopicsLoading(false);
    }
  }, []);

  const handleUpdateCustomTopic = useCallback(
    async (topicId: string, fields: CustomTopicFields): Promise<CustomTopic> => {
      const currentUid = auth.currentUser?.uid;
      if (!currentUid) {
        throw new Error('Sign in first to edit your saved topic.');
      }
      try {
        const updated = await updateStudentCustomTopic(currentUid, topicId, fields);
        setCustomTopics((prev) => prev.map((t) => (t.id === topicId ? updated : t)));
        return updated;
      } catch (error) {
        throw new Error(
          parseFriendlyError(
            error,
            'Could not save your topic changes right now. Check your connection and try again.',
          ),
        );
      }
    },
    [],
  );

  const handleDeleteCustomTopic = useCallback(async (topicId: string): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) {
      throw new Error('Sign in first to delete your saved topic.');
    }
    try {
      await deleteStudentCustomTopic(currentUid, topicId);
      setCustomTopics((prev) => prev.filter((t) => t.id !== topicId));
    } catch (error) {
      throw new Error(
        parseFriendlyError(
          error,
          'Could not delete this topic right now. Check your connection and try again.',
        ),
      );
    }
  }, []);

  const loadCheckIns = useCallback(async (uid: string): Promise<SkillCheckIn[]> => {
    setCheckInsLoading(true);
    setCheckInsError(null);
    try {
      const loaded = await getStudentCheckIns(uid);
      setCheckIns(loaded);
      return loaded;
    } catch (error) {
      setCheckInsError(
        parseFriendlyError(
          error,
          'Could not load your saved check-ins right now. Check your connection and retry.',
        ),
      );
      return [];
    } finally {
      setCheckInsLoading(false);
    }
  }, []);

  const handleCreateCheckIn = useCallback(
    async (target: CheckInSkillTarget, fields: SkillCheckInFields): Promise<SkillCheckIn> => {
      const currentUid = auth.currentUser?.uid;
      if (!currentUid) {
        throw new Error('Sign in first to save a check-in.');
      }
      try {
        const created = await createStudentCheckIn(currentUid, target, fields);
        setCheckIns((prev) => [created, ...prev]);
        return created;
      } catch (error) {
        throw new Error(
          parseFriendlyError(
            error,
            'Could not save your check-in right now. Check your connection and retry.',
          ),
        );
      }
    },
    [],
  );

  const handleUpdateCheckIn = useCallback(
    async (checkInId: string, fields: SkillCheckInFields): Promise<SkillCheckIn> => {
      const currentUid = auth.currentUser?.uid;
      if (!currentUid) {
        throw new Error('Sign in first to edit your check-in.');
      }
      try {
        const updated = await updateStudentCheckIn(currentUid, checkInId, fields);
        setCheckIns((prev) => prev.map((c) => (c.id === checkInId ? updated : c)));
        return updated;
      } catch (error) {
        throw new Error(
          parseFriendlyError(
            error,
            'Could not save your check-in changes right now. Check your connection and retry.',
          ),
        );
      }
    },
    [],
  );

  const handleDeleteCheckIn = useCallback(async (checkInId: string): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) {
      throw new Error('Sign in first to delete your check-in.');
    }
    try {
      await deleteStudentCheckIn(currentUid, checkInId);
      setCheckIns((prev) => prev.filter((c) => c.id !== checkInId));
    } catch (error) {
      throw new Error(
        parseFriendlyError(
          error,
          'Could not delete this check-in right now. Check your connection and retry.',
        ),
      );
    }
  }, []);

  const loadEntries = useCallback(async (uid: string): Promise<ReflectionEntry[]> => {
    setEntriesLoading(true);
    setEntriesError(null);
    try {
      const loaded = await listUserEntries(uid);
      setEntries(loaded);
      return loaded;
    } catch (error) {
      setEntriesError(
        parseFriendlyError(
          error,
          'Could not load your saved activity entries right now. Check your connection and retry.',
        ),
      );
      return [];
    } finally {
      setEntriesLoading(false);
    }
  }, []);

  const handleSaveActivityEntry = useCallback(
    async (params: {
      activity: ExampleActivity;
      pathInfo: ExplorationPath;
      fields: ReflectionFields;
      status: EntryStatus;
      existingEntry: ReflectionEntry | null;
    }): Promise<string> => {
      const currentUid = auth.currentUser?.uid;
      if (!currentUid) {
        throw new Error('Sign in first to save an activity reflection.');
      }
      try {
        const entryId = await saveActivityEntry({
          uid: currentUid,
          ...params,
        });
        await loadEntries(currentUid);
        return entryId;
      } catch (error) {
        throw new Error(
          parseFriendlyError(
            error,
            'Could not save your reflection right now. Check your connection and retry.',
          ),
        );
      }
    },
    [loadEntries],
  );

  const handleDeleteEntry = useCallback(async (entryId: string): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) {
      throw new Error('Sign in first to delete your activity entry.');
    }
    try {
      await deleteSingleEntry(currentUid, entryId);
      setEntries((prev) => prev.filter((e) => e.id !== entryId));
    } catch (error) {
      throw new Error(
        parseFriendlyError(
          error,
          'Could not delete this activity entry right now. Check your connection and retry.',
        ),
      );
    }
  }, []);

  const loadTrackedSkills = useCallback(async (uid: string): Promise<TrackedSkillsMap> => {
    setTrackedSkillsLoading(true);
    setTrackedSkillsError(null);
    try {
      const loaded = await getStudentTrackedSkills(uid);
      setTrackedSkills(loaded);
      return loaded;
    } catch (error) {
      setTrackedSkillsError(
        parseFriendlyError(
          error,
          'Could not load your active and paused skill status right now. Check your connection and retry.',
        ),
      );
      return {};
    } finally {
      setTrackedSkillsLoading(false);
    }
  }, []);

  const handleSetSkillTrackingStatus = useCallback(
    async (target: CheckInSkillTarget, status: SkillTrackingStatus): Promise<void> => {
      const currentUid = auth.currentUser?.uid;
      if (!currentUid) {
        throw new Error('Sign in first to update skill tracking status.');
      }
      try {
        const existing = trackedSkills[target.skillKey];
        const saved = await setStudentSkillTrackingStatus(currentUid, target, status, existing);
        setTrackedSkills((prev) => ({ ...prev, [saved.skillKey]: saved }));
      } catch (error) {
        throw new Error(
          parseFriendlyError(
            error,
            'Could not update tracking status right now. Check your connection and retry.',
          ),
        );
      }
    },
    [trackedSkills],
  );

  const loadProfileLinks = useCallback(async (uid: string): Promise<ProfileLinkRecord[]> => {
    setProfileLinksLoading(true);
    setProfileLinksError(null);
    try {
      const loaded = await getOwnProfileLinks(uid);
      setProfileLinks(loaded);
      return loaded;
    } catch (error) {
      setProfileLinksError(
        parseFriendlyError(
          error,
          'Could not load your saved profile links right now. Check your connection and retry.',
        ),
      );
      return [];
    } finally {
      setProfileLinksLoading(false);
    }
  }, []);

  const loadChecklist = useCallback(async (uid: string): Promise<ExplorationChecklistItem[]> => {
    setChecklistLoading(true);
    setChecklistError(null);
    try {
      const loaded = await getUserExplorationChecklist(uid);
      setChecklistItems(loaded);
      return loaded;
    } catch (error) {
      setChecklistError(
        parseFriendlyError(
          error,
          'Could not load your Active Learnings right now. Check your connection and retry.',
        ),
      );
      return [];
    } finally {
      setChecklistLoading(false);
    }
  }, []);

  const handleAddToChecklist = useCallback(
    async (params: {
      topicType: ExplorationChecklistTopicType;
      topicId: string;
      chosenTitle: string;
      status?: ExplorationChecklistStatus;
    }): Promise<{ item: ExplorationChecklistItem; alreadyExists: boolean }> => {
      const currentUid = auth.currentUser?.uid;
      if (!currentUid) {
        throw new Error('Sign in first to add this topic to your checklist.');
      }
      try {
        const result = await addTopicToExplorationChecklist(currentUid, params);
        setChecklistItems((prev) => {
          const existsInState = prev.some((x) => x.itemId === result.item.itemId);
          return existsInState ? prev : [result.item, ...prev];
        });
        return result;
      } catch (error) {
        throw new Error(
          parseFriendlyError(
            error,
            'Could not save this topic to your checklist right now. Check your connection and try again.',
          ),
        );
      }
    },
    [],
  );

  const handleUpdateChecklistStatus = useCallback(
    async (itemId: string, status: ExplorationChecklistStatus): Promise<void> => {
      const currentUid = auth.currentUser?.uid;
      if (!currentUid) {
        throw new Error('Sign in first to update your checklist status.');
      }
      try {
        const updated = await updateExplorationChecklistItem(currentUid, itemId, { status });
        setChecklistItems((prev) =>
          prev.map((item) => (item.itemId === itemId ? updated : item)),
        );
      } catch (error) {
        throw new Error(
          parseFriendlyError(
            error,
            'Could not update checklist status right now. Check your connection and try again.',
          ),
        );
      }
    },
    [],
  );

  const handleRemoveChecklistItem = useCallback(async (itemId: string): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) {
      throw new Error('Sign in first to remove a topic from your checklist.');
    }
    try {
      await removeExplorationChecklistItem(currentUid, itemId);
      setChecklistItems((prev) => prev.filter((item) => item.itemId !== itemId));
    } catch (error) {
      throw new Error(
        parseFriendlyError(
          error,
          'Could not remove this topic from your checklist right now. Check your connection and try again.',
        ),
      );
    }
  }, []);

  // Load returning student's profile, questionnaire, saved learning resources, custom topics, check-ins, entries, tracking status, profile links, and checklist
  useEffect(() => {
    if (!authReady || !user) return;
    void loadProfile(user.uid);
    void loadQuestionnaire(user.uid);
    void loadSavedResources(user.uid);
    void loadCustomTopics(user.uid);
    void loadCheckIns(user.uid);
    void loadEntries(user.uid);
    void loadTrackedSkills(user.uid);
    void loadProfileLinks(user.uid);
    void loadChecklist(user.uid);
  }, [
    authReady,
    user,
    loadProfile,
    loadQuestionnaire,
    loadSavedResources,
    loadCustomTopics,
    loadCheckIns,
    loadEntries,
    loadTrackedSkills,
    loadProfileLinks,
    loadChecklist,
  ]);

  // Sync browser Back/Forward and manual hash edits
  useEffect(() => {
    const onHashChange = () => {
      setView(hashToView(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextView: AppView) => {
    setSignOutError(null);
    const nextHash = viewToHash(nextView);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setView(nextView);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleAuthSuccess = useCallback(
    async (isNewAccount: boolean) => {
      const returnTo =
        view.page === 'login' || view.page === 'signup' || view.page === 'signin'
          ? view.returnTo
          : view.page === 'profile-setup'
            ? view.returnTo
            : view.page === 'exploration' || view.page === 'home'
              ? undefined
              : view;
      const currentUid = auth.currentUser?.uid;
      if (!currentUid || isNewAccount) {
        if (currentUid && isNewAccount) {
          markWelcomeGuidePending(currentUid);
          setShowWelcomeGuide(true);
        }
        navigate({ page: 'profile-setup', isNewAccount, returnTo });
        return;
      }
      const existingProfile = await loadProfile(currentUid);
      if (existingProfile) {
        navigate(returnTo ?? { page: 'exploration' });
      } else {
        navigate({ page: 'profile-setup', isNewAccount: false, returnTo });
      }
    },
    [loadProfile, navigate, view],
  );

  const handleDismissWelcomeGuide = useCallback(() => {
    const currentUid = auth.currentUser?.uid;
    if (currentUid) {
      dismissWelcomeGuide(currentUid);
    }
    setShowWelcomeGuide(false);
  }, []);

  const handleExploreFromWelcomeGuide = useCallback(() => {
    const currentUid = auth.currentUser?.uid;
    if (currentUid) {
      dismissWelcomeGuide(currentUid);
    }
    setShowWelcomeGuide(false);
    navigate({ page: 'paths', pathFilter: 'all' });
  }, [navigate]);

  const persistPatternState = useCallback(
    (
      uid: string,
      nextReview: LearningPatternReview | null,
      nextDecision: PatternReviewDecision,
      nextCorrection: string,
      nextObsResponses: Record<string, ObservationFeedback> = observationResponses,
    ) => {
      savePatternReviewState({
        uid,
        review: nextReview,
        decision: nextDecision,
        correctionNote: nextCorrection,
        observationResponses: nextObsResponses,
        updatedAt: new Date().toISOString(),
      });
    },
    [observationResponses],
  );

  const handleRunPatternReview = useCallback(
    async (overrideCorrectionNote?: string): Promise<void> => {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        setPatternReviewError('Please sign in to review your learning patterns.');
        return;
      }
      const targetUid = currentUser.uid;
      const effectiveCorrection =
        overrideCorrectionNote !== undefined ? overrideCorrectionNote : patternCorrectionNote;

      setPatternReviewLoading(true);
      setPatternReviewError(null);

      try {
        const payload = buildLearningPatternRequestPayload({
          uid: targetUid,
          profile,
          questionnaire,
          checklistItems,
          customTopics,
          trackedSkills,
          checkIns,
          studentCorrectionNote: effectiveCorrection,
        });
        const nextReview = await requestLearningPatternReview({
          user: currentUser,
          payload,
        });

        // Guard against account switch mid-request
        if (auth.currentUser?.uid !== targetUid) return;

        setPatternReview(nextReview);
        setPatternDecision('none');
        setObservationResponses({});
        persistPatternState(targetUid, nextReview, 'none', effectiveCorrection, {});
      } catch (error) {
        if (auth.currentUser?.uid !== targetUid) return;
        setPatternReviewError(
          error instanceof Error && error.message
            ? error.message
            : 'Could not complete your learning patterns review right now. Your saved check-ins and Active Learnings remain unchanged.',
        );
      } finally {
        if (auth.currentUser?.uid === targetUid) {
          setPatternReviewLoading(false);
        }
      }
    },
    [
      checkIns,
      checklistItems,
      customTopics,
      patternCorrectionNote,
      persistPatternState,
      profile,
      questionnaire,
      trackedSkills,
    ],
  );

  const handleAcceptPatternReview = useCallback(() => {
    const currentUid = auth.currentUser?.uid;
    setPatternDecision('accepted');
    if (currentUid) {
      persistPatternState(currentUid, patternReview, 'accepted', patternCorrectionNote);
    }
  }, [patternCorrectionNote, patternReview, persistPatternState]);

  const handleIgnorePatternReview = useCallback(() => {
    const currentUid = auth.currentUser?.uid;
    setPatternDecision('ignored');
    if (currentUid) {
      persistPatternState(currentUid, patternReview, 'ignored', patternCorrectionNote);
    }
  }, [patternCorrectionNote, patternReview, persistPatternState]);

  const handleResetPatternDecision = useCallback(() => {
    const currentUid = auth.currentUser?.uid;
    setPatternDecision('none');
    if (currentUid) {
      persistPatternState(currentUid, patternReview, 'none', patternCorrectionNote);
    }
  }, [patternCorrectionNote, patternReview, persistPatternState]);

  const handleSavePatternCorrection = useCallback(
    (note: string) => {
      const currentUid = auth.currentUser?.uid;
      const trimmed = note.trim();
      const nextDecision: PatternReviewDecision = trimmed ? 'corrected' : 'none';
      setPatternCorrectionNote(note);
      setPatternDecision(nextDecision);
      if (currentUid) {
        persistPatternState(currentUid, patternReview, nextDecision, note);
      }
    },
    [patternReview, persistPatternState],
  );

  const handleSaveObservationFeedback = useCallback(
    (observationId: string, feedback: ObservationFeedback | null) => {
      const currentUid = auth.currentUser?.uid;
      setObservationResponses((prev) => {
        const next = { ...prev };
        if (!feedback) {
          delete next[observationId];
        } else {
          next[observationId] = feedback;
        }
        if (currentUid) {
          persistPatternState(
            currentUid,
            patternReview,
            patternDecision,
            patternCorrectionNote,
            next,
          );
        }
        return next;
      });
    },
    [patternCorrectionNote, patternDecision, patternReview, persistPatternState],
  );

  const handleReviewPatternsAction = useCallback(() => {
    navigate({ page: 'patterns' });
    if (auth.currentUser) {
      void handleRunPatternReview();
    }
  }, [handleRunPatternReview, navigate]);

  const handleRefreshAuthUser = useCallback(async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (!current) return false;
    await current.reload();
    await current.getIdToken(true);
    setUser(auth.currentUser);
    setAuthRefreshVersion((v) => v + 1);
    return Boolean(auth.currentUser?.emailVerified);
  }, []);

  const handleSignOut = useCallback(async () => {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await signOut(auth);
      clearAllSessionDrafts();
      clearAllSuggestionChoices();
      clearAllPatternReviewStates();
      setProfile(null);
      setProfileLoadError(null);
      setQuestionnaire(null);
      setQuestionnaireLoadError(null);
      setSavedResources({});
      setSavedResourcesError(null);
      setCustomTopics([]);
      setCustomTopicsError(null);
      setCheckIns([]);
      setCheckInsError(null);
      setEntries([]);
      setEntriesError(null);
      setTrackedSkills({});
      setTrackedSkillsError(null);
      setProfileLinks([]);
      setProfileLinksError(null);
      setChecklistItems([]);
      setChecklistError(null);
      setPatternReview(null);
      setPatternReviewLoading(false);
      setPatternReviewError(null);
      setPatternDecision('none');
      setPatternCorrectionNote('');
      setObservationResponses({});
      setShowWelcomeGuide(false);
      navigate({ page: 'login' });
    } catch {
      setSignOutError('Could not sign out right now. Check your connection and try again.');
    } finally {
      setSigningOut(false);
    }
  }, [navigate]);

  // Access gate: wait for Firebase auth check before showing any screen or navigation
  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-ink">
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center gap-3 rounded-lg border border-border-hairline bg-surface px-8 py-7 text-center"
        >
          <Loader2 className="h-5 w-5 animate-spin text-accent" strokeWidth={2} aria-hidden="true" />
          <p className="font-display text-lg font-semibold text-ink">{WORKING_TITLE}</p>
          <p className="text-sm text-ink-muted">Checking your sign-in session...</p>
        </div>
      </div>
    );
  }

  // Access gate: unauthenticated visitors see only the sign-in/sign-up screen for every route
  if (!user) {
    const authMode = view.page === 'signup' ? 'signup' : 'login';
    const gatedReturnTo =
      view.page === 'login' || view.page === 'signup' || view.page === 'signin'
        ? view.returnTo
        : view.page === 'profile-setup'
          ? view.returnTo
          : view.page === 'exploration' || view.page === 'home'
            ? undefined
            : view;

    return (
      <div className="flex min-h-screen flex-col bg-canvas text-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to sign-in
        </a>
        <header className="border-b border-border-hairline bg-canvas px-4 py-4 sm:px-6">
          <div className="mx-auto max-w-lg">
            <p className="font-display text-lg font-semibold tracking-tight text-ink">
              {WORKING_TITLE}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">{PRODUCT_SUBTITLE}</p>
          </div>
        </header>
        <main id="main-content" className="flex-1">
          <AuthView
            initialMode={authMode}
            hideBackToWorkspace
            onModeChange={(nextMode) =>
              navigate({
                page: nextMode === 'signup' ? 'signup' : 'login',
                returnTo: gatedReturnTo,
              })
            }
            onSuccess={handleAuthSuccess}
            onCancel={() => {}}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink md:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <WorkspaceNav
        currentView={view}
        user={user}
        authReady={authReady}
        hasProfile={profile !== null}
        displayName={getAccountDisplayLabel(profile, user?.displayName)}
        signingOut={signingOut}
        onSignOut={handleSignOut}
        onNavigate={navigate}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <main id="main-content" className="flex-1">
          {(view.page === 'exploration' || view.page === 'home') && (
            <ExplorationView
              user={user}
              authReady={authReady}
              profile={profile}
              profileLoading={profileLoading}
              questionnaire={questionnaire}
              questionnaireLoading={questionnaireLoading}
              customTopics={customTopics}
              checkIns={checkIns}
              checkInsLoading={checkInsLoading}
              entries={entries}
              entriesLoading={entriesLoading}
              trackedSkills={trackedSkills}
              trackedSkillsLoading={trackedSkillsLoading}
              checklistItems={checklistItems}
              checklistLoading={checklistLoading}
              checklistError={checklistError}
              onRetryChecklist={() => {
                if (user) void loadChecklist(user.uid);
              }}
              onUpdateChecklistStatus={handleUpdateChecklistStatus}
              onRemoveChecklistItem={handleRemoveChecklistItem}
              onReviewPatterns={handleReviewPatternsAction}
              onNavigate={navigate}
              showWelcomeGuide={showWelcomeGuide}
              onDismissWelcomeGuide={handleDismissWelcomeGuide}
              onExploreFromWelcomeGuide={handleExploreFromWelcomeGuide}
            />
          )}

          {view.page === 'active-learnings' && (
            <ActiveLearningsView
              user={user}
              authReady={authReady}
              customTopics={customTopics}
              checklistItems={checklistItems}
              checklistLoading={checklistLoading}
              checklistError={checklistError}
              onRetryChecklist={() => {
                if (user) void loadChecklist(user.uid);
              }}
              onUpdateChecklistStatus={handleUpdateChecklistStatus}
              onRemoveChecklistItem={handleRemoveChecklistItem}
              onReviewPatterns={handleReviewPatternsAction}
              onNavigate={navigate}
            />
          )}

          {view.page === 'paths' && (
            <PathsIndexView
              selectedFilter={view.pathFilter ?? 'all'}
              onFilterChange={(pathFilter) => navigate({ page: 'paths', pathFilter })}
              user={user}
              customTopics={customTopics}
              customTopicsLoading={customTopicsLoading}
              customTopicsError={customTopicsError}
              onRetryCustomTopics={() => {
                if (user) void loadCustomTopics(user.uid);
              }}
              onNavigate={navigate}
            />
          )}

          {view.page === 'catalog-topic' && (
            <CatalogTopicDetailView
              catalogTopicId={view.catalogTopicId}
              scrollToResources={view.scrollToResources}
              user={user}
              authReady={authReady}
              hasProfile={profile !== null}
              savedResources={savedResources}
              savedResourcesLoading={savedResourcesLoading}
              savedResourcesError={savedResourcesError}
              onRetrySavedResources={() => {
                if (user) void loadSavedResources(user.uid);
              }}
              onSaveResourceStatus={handleSaveResourceStatus}
              onRemoveResourceStatus={handleRemoveResourceStatus}
              checklistItems={checklistItems}
              checklistLoading={checklistLoading}
              onAddToChecklist={handleAddToChecklist}
              onUpdateChecklistStatus={handleUpdateChecklistStatus}
              onRemoveChecklistItem={handleRemoveChecklistItem}
              onNavigate={navigate}
            />
          )}

          {view.page === 'topic' && (
            <CustomTopicDetailView
              topicId={view.topicId}
              scrollToResources={view.scrollToResources}
              user={user}
              authReady={authReady}
              hasProfile={profile !== null}
              customTopics={customTopics}
              customTopicsLoading={customTopicsLoading}
              checkIns={checkIns}
              checklistItems={checklistItems}
              checklistLoading={checklistLoading}
              onAddToChecklist={handleAddToChecklist}
              onUpdateChecklistStatus={handleUpdateChecklistStatus}
              onRemoveChecklistItem={handleRemoveChecklistItem}
              onUpdateTopic={handleUpdateCustomTopic}
              onDeleteTopic={handleDeleteCustomTopic}
              onNavigate={navigate}
            />
          )}

          {view.page === 'path' && (
            <PathDetailView
              pathId={view.pathId}
              user={user}
              authReady={authReady}
              hasProfile={profile !== null}
              savedResources={savedResources}
              savedResourcesLoading={savedResourcesLoading}
              savedResourcesError={savedResourcesError}
              checkIns={checkIns}
              onRetrySavedResources={() => {
                if (user) void loadSavedResources(user.uid);
              }}
              onSaveResourceStatus={handleSaveResourceStatus}
              onRemoveResourceStatus={handleRemoveResourceStatus}
              onNavigate={navigate}
            />
          )}

          {view.page === 'activity' && (
            <ActivityView
              activityId={view.activityId}
              user={user}
              authReady={authReady}
              hasProfile={profile !== null}
              savedResources={savedResources}
              savedResourcesLoading={savedResourcesLoading}
              savedResourcesError={savedResourcesError}
              onRetrySavedResources={() => {
                if (user) void loadSavedResources(user.uid);
              }}
              onSaveResourceStatus={handleSaveResourceStatus}
              onRemoveResourceStatus={handleRemoveResourceStatus}
              entries={entries}
              entriesLoading={entriesLoading}
              entriesError={entriesError}
              onRetryEntries={() => {
                if (user) void loadEntries(user.uid);
              }}
              onSaveActivityEntry={handleSaveActivityEntry}
              onNavigate={navigate}
            />
          )}

          {view.page === 'check-ins' && (
            <CheckInsView
              initialSkillKey={view.skillKey}
              user={user}
              authReady={authReady}
              profile={profile}
              customTopics={customTopics}
              checklistItems={checklistItems}
              checklistLoading={checklistLoading}
              checklistError={checklistError}
              onRetryChecklist={() => {
                if (user) void loadChecklist(user.uid);
              }}
              checkIns={checkIns}
              checkInsLoading={checkInsLoading}
              checkInsError={checkInsError}
              onRetryLoad={() => {
                if (user) void loadCheckIns(user.uid);
              }}
              onCreateCheckIn={handleCreateCheckIn}
              onUpdateCheckIn={handleUpdateCheckIn}
              onDeleteCheckIn={handleDeleteCheckIn}
              onSelectSkillKey={(skillKey) => {
                const nextHash = viewToHash({ page: 'check-ins', skillKey });
                if (window.location.hash !== nextHash) {
                  window.history.replaceState(null, '', nextHash);
                }
              }}
              onNavigate={navigate}
            />
          )}

          {view.page === 'history' && (
            <LearningHistoryView
              initialSkillKey={view.skillKey}
              user={user}
              authReady={authReady}
              profile={profile}
              customTopics={customTopics}
              checklistItems={checklistItems}
              checkIns={checkIns}
              checkInsLoading={checkInsLoading}
              checkInsError={checkInsError}
              entries={entries}
              entriesLoading={entriesLoading}
              entriesError={entriesError}
              trackedSkills={trackedSkills}
              trackedSkillsLoading={trackedSkillsLoading}
              trackedSkillsError={trackedSkillsError}
              onRetryAll={() => {
                if (!user) return;
                void loadCheckIns(user.uid);
                void loadEntries(user.uid);
                void loadTrackedSkills(user.uid);
              }}
              onSetTrackingStatus={handleSetSkillTrackingStatus}
              onDeleteCheckIn={handleDeleteCheckIn}
              onDeleteEntry={handleDeleteEntry}
              onSelectSkillKey={(skillKey) => {
                const nextHash = viewToHash({ page: 'history', skillKey });
                if (window.location.hash !== nextHash) {
                  window.history.replaceState(null, '', nextHash);
                }
              }}
              onReviewPatterns={handleReviewPatternsAction}
              onNavigate={navigate}
            />
          )}

          {view.page === 'patterns' && (
            <LearningPatternsView
              user={user}
              authReady={authReady}
              profile={profile}
              profileLoading={profileLoading}
              questionnaire={questionnaire}
              questionnaireLoading={questionnaireLoading}
              checklistItems={checklistItems}
              checklistLoading={checklistLoading}
              customTopics={customTopics}
              trackedSkills={trackedSkills}
              checkIns={checkIns}
              checkInsLoading={checkInsLoading}
              review={patternReview}
              reviewLoading={patternReviewLoading}
              reviewError={patternReviewError}
              decision={patternDecision}
              correctionNote={patternCorrectionNote}
              observationResponses={observationResponses}
              onRunReview={handleRunPatternReview}
              onAcceptReview={handleAcceptPatternReview}
              onIgnoreReview={handleIgnorePatternReview}
              onResetDecision={handleResetPatternDecision}
              onSaveCorrection={handleSavePatternCorrection}
              onSaveObservationFeedback={handleSaveObservationFeedback}
              onNavigate={navigate}
            />
          )}

          {view.page === 'entry' && (
            <EntryView
              entry={entries.find((e) => e.id === view.entryId) ?? null}
              user={user}
              onDirtyChange={() => {
                /* Drafts persist automatically in sessionStorage */
              }}
              onUpdated={async () => {
                if (user) await loadEntries(user.uid);
              }}
              onDeleted={async () => {
                if (user) await loadEntries(user.uid);
                navigate({ page: 'history' });
              }}
              onNavigate={navigate}
            />
          )}

          {view.page === 'journal' && <JournalView onNavigate={navigate} />}

          {view.page === 'how-it-works' && <HowItWorksView onNavigate={navigate} />}

          {(view.page === 'login' || view.page === 'signin') && (
            <AuthView
              initialMode="login"
              onModeChange={(nextMode) =>
                navigate({
                  page: nextMode === 'signup' ? 'signup' : 'login',
                  returnTo: view.returnTo,
                })
              }
              onSuccess={handleAuthSuccess}
              onCancel={() => navigate(view.returnTo ?? { page: 'paths', pathFilter: 'all' })}
            />
          )}

          {view.page === 'signup' && (
            <AuthView
              initialMode="signup"
              onModeChange={(nextMode) =>
                navigate({
                  page: nextMode === 'signup' ? 'signup' : 'login',
                  returnTo: view.returnTo,
                })
              }
              onSuccess={handleAuthSuccess}
              onCancel={() => navigate(view.returnTo ?? { page: 'paths', pathFilter: 'all' })}
            />
          )}

          {view.page === 'profile-setup' && (
            <ProfileSetupView
              user={user}
              authReady={authReady}
              profile={profile}
              profileLoading={profileLoading}
              profileLoadError={profileLoadError}
              returnTo={view.returnTo}
              onRetryLoad={() => {
                if (user) void loadProfile(user.uid);
              }}
              onProfileSaved={(saved, isNewProfile) => {
                setProfile(saved);
                if (view.returnTo) {
                  navigate(view.returnTo);
                  return;
                }
                if (isNewProfile) {
                  navigate({ page: 'questionnaire', fromProfileSetup: true });
                }
              }}
              onRefreshEmailVerification={handleRefreshAuthUser}
              onSignOut={handleSignOut}
              signingOut={signingOut}
              signOutError={signOutError}
              onNavigate={navigate}
            />
          )}

          {view.page === 'questionnaire' && (
            <QuestionnaireView
              user={user}
              authReady={authReady}
              profile={profile}
              profileLoading={profileLoading}
              profileLoadError={profileLoadError}
              onRetryProfileLoad={() => {
                if (user) void loadProfile(user.uid);
              }}
              onProfileSaved={(saved) => setProfile(saved)}
              questionnaire={questionnaire}
              questionnaireLoading={questionnaireLoading}
              questionnaireLoadError={questionnaireLoadError}
              onRetryQuestionnaireLoad={() => {
                if (user) void loadQuestionnaire(user.uid);
              }}
              onQuestionnaireSaved={(saved) => setQuestionnaire(saved)}
              fromProfileSetup={view.fromProfileSetup}
              onSignOut={handleSignOut}
              signingOut={signingOut}
              signOutError={signOutError}
              onNavigate={navigate}
            />
          )}

          {view.page === 'suggestions' && (
            <SuggestionsView
              user={user}
              authReady={authReady}
              profile={profile}
              profileLoading={profileLoading}
              profileLoadError={profileLoadError}
              onRetryProfileLoad={() => {
                if (user) void loadProfile(user.uid);
              }}
              questionnaire={questionnaire}
              questionnaireLoading={questionnaireLoading}
              questionnaireLoadError={questionnaireLoadError}
              onRetryQuestionnaireLoad={() => {
                if (user) void loadQuestionnaire(user.uid);
              }}
              savedResources={savedResources}
              savedResourcesLoading={savedResourcesLoading}
              savedResourcesError={savedResourcesError}
              onRetrySavedResources={() => {
                if (user) void loadSavedResources(user.uid);
              }}
              onSaveResourceStatus={handleSaveResourceStatus}
              onRemoveResourceStatus={handleRemoveResourceStatus}
              onNavigate={navigate}
            />
          )}

          {view.page === 'account' && (
            <AccountView
              user={user}
              authReady={authReady}
              profile={profile}
              profileLoading={profileLoading}
              questionnaire={questionnaire}
              questionnaireLoading={questionnaireLoading}
              savedResources={savedResources}
              savedResourcesLoading={savedResourcesLoading}
              customTopics={customTopics}
              customTopicsLoading={customTopicsLoading}
              checkIns={checkIns}
              checkInsLoading={checkInsLoading}
              profileLinks={profileLinks}
              profileLinksLoading={profileLinksLoading}
              signingOut={signingOut}
              signOutError={signOutError}
              onRefreshEmailVerification={handleRefreshAuthUser}
              onSignOut={handleSignOut}
              onNavigate={navigate}
            />
          )}
        </main>

        <footer className="mt-14 border-t border-border-hairline bg-canvas">
          <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p>
              <span className="font-semibold text-ink">{WORKING_TITLE}</span> · {PRODUCT_SUBTITLE}{' '}
              · Saved privately per student account
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <button
                type="button"
                onClick={() => navigate({ page: 'exploration' })}
                className="inline-flex min-h-[44px] items-center hover:text-ink hover:underline hover:underline-offset-4 sm:min-h-[36px]"
              >
                My exploration
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'active-learnings' })}
                className="inline-flex min-h-[44px] items-center hover:text-ink hover:underline hover:underline-offset-4 sm:min-h-[36px]"
              >
                Active Learnings
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'paths', pathFilter: 'all' })}
                className="inline-flex min-h-[44px] items-center hover:text-ink hover:underline hover:underline-offset-4 sm:min-h-[36px]"
              >
                Exploring paths
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'journal' })}
                className="inline-flex min-h-[44px] items-center hover:text-ink hover:underline hover:underline-offset-4 sm:min-h-[36px]"
              >
                My journal
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'how-it-works' })}
                className="inline-flex min-h-[44px] items-center hover:text-ink hover:underline hover:underline-offset-4 sm:min-h-[36px]"
              >
                How it works
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

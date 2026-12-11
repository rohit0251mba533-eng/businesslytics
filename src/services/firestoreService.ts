import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db } from '../firebase';
import type { SavedAnalysisDoc, UserProfileDoc } from '../types/analytics';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function clampString(val: string | undefined, maxLen: number, fallback = ''): string {
  const trimmed = (val ?? fallback).trim();
  return trimmed.slice(0, maxLen);
}

export async function getUserProfile(uid: string): Promise<UserProfileDoc | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfileDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserProfile(user: User, preferredName?: string): Promise<UserProfileDoc> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfileDoc;
    }

    const displayName = clampString(
      preferredName || user.displayName || user.email?.split('@')[0] || 'Businesslytics Analyst',
      120,
      'Businesslytics Analyst'
    );
    const email = clampString(user.email || 'analyst@businesslytics.local', 254);

    const newProfile: UserProfileDoc = {
      uid: user.uid,
      name: displayName,
      email,
      organization: '',
      roleTitle: 'Real Estate & Analytics Advisor',
      defaultMaxFileMb: 25,
      defaultAiSampleRows: 12,
      geminiConsentGiven: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, newProfile);
    const created = await getDoc(ref);
    return (created.exists() ? created.data() : newProfile) as UserProfileDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfileDoc,
      'name' | 'organization' | 'roleTitle' | 'defaultMaxFileMb' | 'defaultAiSampleRows' | 'geminiConsentGiven'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const sanitized = stripUndefinedDeep({
      ...(updates.name !== undefined ? { name: clampString(updates.name, 120, 'Analyst') } : {}),
      ...(updates.organization !== undefined ? { organization: clampString(updates.organization, 160) } : {}),
      ...(updates.roleTitle !== undefined ? { roleTitle: clampString(updates.roleTitle, 120) } : {}),
      ...(updates.defaultMaxFileMb !== undefined
        ? { defaultMaxFileMb: Math.min(50, Math.max(1, Number(updates.defaultMaxFileMb))) }
        : {}),
      ...(updates.defaultAiSampleRows !== undefined
        ? { defaultAiSampleRows: Math.min(50, Math.max(0, Number(updates.defaultAiSampleRows))) }
        : {}),
      ...(updates.geminiConsentGiven !== undefined ? { geminiConsentGiven: Boolean(updates.geminiConsentGiven) } : {}),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(ref, sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveAnalysisRecord(
  uid: string,
  payload: Omit<SavedAnalysisDoc, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'createdAtIso'>
): Promise<SavedAnalysisDoc> {
  const analysisId = `an_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${uid}/analyses/${analysisId}`;

  try {
    // Ensure parent user document exists to satisfy Master Gate rule
    if (auth.currentUser) {
      await ensureUserProfile(auth.currentUser);
    }

    const docData = stripUndefinedDeep({
      id: analysisId,
      userId: uid,
      datasetName: clampString(payload.datasetName, 200, 'dataset.csv'),
      fileFormat: payload.fileFormat,
      rowCount: Math.max(0, Math.trunc(payload.rowCount)),
      columnCount: Math.max(0, Math.trunc(payload.columnCount)),
      completenessPct: Math.min(100, Math.max(0, Number(payload.completenessPct))),
      ...(payload.selectedObjective ? { selectedObjective: clampString(payload.selectedObjective, 200) } : {}),
      ...(payload.selectedTarget ? { selectedTarget: clampString(payload.selectedTarget, 120) } : {}),
      profileSummary: payload.profileSummary,
      recommendations: payload.recommendations,
      ...(payload.statisticalAnalysis ? { statisticalAnalysis: payload.statisticalAnalysis } : {}),
      businessInsights: payload.businessInsights,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'users', uid, 'analyses', analysisId), docData);
    return {
      ...docData,
      createdAtIso: new Date().toISOString(),
    } as SavedAnalysisDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserAnalyses(uid: string): Promise<SavedAnalysisDoc[]> {
  const path = `users/${uid}/analyses`;
  try {
    const q = query(collection(db, 'users', uid, 'analyses'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const items: SavedAnalysisDoc[] = snap.docs.map((d) => {
      const data = d.data() as SavedAnalysisDoc & { createdAt?: { toDate?: () => Date } };
      let createdAtIso = '';
      if (data.createdAt && typeof data.createdAt === 'object' && typeof data.createdAt.toDate === 'function') {
        createdAtIso = data.createdAt.toDate().toISOString();
      }
      return {
        ...data,
        id: d.id,
        createdAtIso,
      };
    });

    items.sort((a, b) => (b.createdAtIso ?? '').localeCompare(a.createdAtIso ?? ''));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteUserAnalysis(uid: string, analysisId: string): Promise<void> {
  const path = `users/${uid}/analyses/${analysisId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'analyses', analysisId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

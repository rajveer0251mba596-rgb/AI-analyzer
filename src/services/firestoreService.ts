import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  DatasetProfile,
  GeminiAnalysisReport,
  StoredAnalysisRecord,
  UserProfileDoc,
} from '../types/analytics';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned && SAFE_ID_REGEX.test(cleaned) ? cleaned : `id_${Date.now()}`;
}

export async function ensureUserProfile(
  user: User,
  overrideFullName?: string
): Promise<UserProfileDoc> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (existingSnap.exists()) {
    const data = existingSnap.data() as UserProfileDoc;
    if (overrideFullName && overrideFullName.trim() && overrideFullName.trim() !== data.fullName) {
      const cleanName = overrideFullName.trim().slice(0, 120);
      try {
        await updateDoc(userRef, {
          fullName: cleanName,
          updatedAt: serverTimestamp(),
        });
        return { ...data, fullName: cleanName };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    }
    return data;
  }

  const providerId = user.providerData?.[0]?.providerId;
  const authProvider: 'google' | 'password' = providerId === 'google.com' ? 'google' : 'password';
  const cleanName = (overrideFullName || user.displayName || user.email?.split('@')[0] || 'DataMind User')
    .trim()
    .slice(0, 120);
  const cleanEmail = (user.email || 'user@datamind.local').trim().slice(0, 200);
  const nowIso = new Date().toISOString();

  const profilePayload = {
    uid,
    fullName: cleanName,
    email: cleanEmail,
    authProvider,
    totalAnalyses: 0,
    createdAtIso: nowIso,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userRef, profilePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  return {
    uid,
    fullName: cleanName,
    email: cleanEmail,
    authProvider,
    totalAnalyses: 0,
    createdAtIso: nowIso,
  };
}

export async function updateUserDisplayName(uid: string, fullName: string): Promise<void> {
  const cleanName = fullName.trim().slice(0, 120);
  if (!cleanName) throw new Error('Full name cannot be empty.');
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: cleanName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

function compactProfileForStorage(profile: DatasetProfile): DatasetProfile {
  return {
    ...profile,
    fileName: profile.fileName.slice(0, 255),
    columns: profile.columns.slice(0, 80).map((col) => ({
      ...col,
      topCategories: col.topCategories.slice(0, 5),
      histogram: col.histogram.slice(0, 10),
    })),
    qualityIssues: profile.qualityIssues.slice(0, 30),
  };
}

export async function saveAnalysisRecord(params: {
  user: User;
  profile: DatasetProfile;
  aiReport: GeminiAnalysisReport;
  selectedObjective: string;
  businessContext?: string;
  saveSampleRows: boolean;
  sampleRows: Record<string, string | number | boolean | null>[];
}): Promise<StoredAnalysisRecord> {
  const { user, profile, aiReport, selectedObjective, businessContext, saveSampleRows, sampleRows } = params;
  const uid = user.uid;
  const analysisId = sanitizeId(`anl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const userRef = doc(db, 'users', uid);
  const analysisRef = doc(db, 'users', uid, 'analyses', analysisId);
  const analysisPath = `users/${uid}/analyses/${analysisId}`;

  const primaryObj = aiReport.analytical_objectives[0];
  const primaryObjectiveDetected = (primaryObj?.objective || selectedObjective || 'Exploratory Data Analysis').slice(
    0,
    300
  );
  const recommendedBestAlgorithm = (
    primaryObj?.best_algorithm ||
    primaryObj?.ranked_algorithms?.[0]?.name ||
    'Exploratory Statistical Analysis'
  ).slice(0, 200);

  const nowIso = new Date().toISOString();
  const compactProfile = compactProfileForStorage(profile);

  const recordData: Record<string, unknown> = {
    id: analysisId,
    ownerId: uid,
    fileName: profile.fileName.slice(0, 255),
    fileType: profile.fileType,
    fileSizeBytes: Math.max(1, Math.min(26_214_400, Math.round(profile.fileSizeBytes))),
    rows: Math.max(1, Math.round(profile.rowCount)),
    columns: Math.max(1, Math.round(profile.columnCount)),
    qualityScore: profile.qualityBreakdown.overallScore,
    selectedObjective: selectedObjective.slice(0, 200),
    primaryObjectiveDetected,
    recommendedBestAlgorithm,
    profileSummary: compactProfile,
    aiReport,
    createdAtIso: nowIso,
    createdAt: serverTimestamp(),
  };

  if (businessContext && businessContext.trim()) {
    recordData.businessContext = businessContext.trim().slice(0, 500);
  }

  if (saveSampleRows && sampleRows.length > 0) {
    recordData.savedSampleRows = sampleRows.slice(0, 20);
  }

  let userExists = false;
  try {
    const snap = await getDoc(userRef);
    userExists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  const batch = writeBatch(db);
  if (!userExists) {
    const providerId = user.providerData?.[0]?.providerId;
    batch.set(userRef, {
      uid,
      fullName: (user.displayName || user.email?.split('@')[0] || 'DataMind User').slice(0, 120),
      email: (user.email || 'user@datamind.local').slice(0, 200),
      authProvider: providerId === 'google.com' ? 'google' : 'password',
      totalAnalyses: 1,
      createdAtIso: nowIso,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(userRef, {
      totalAnalyses: increment(1),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(analysisRef, recordData);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, analysisPath);
  }

  return {
    id: analysisId,
    ownerId: uid,
    fileName: profile.fileName,
    fileType: profile.fileType,
    fileSizeBytes: profile.fileSizeBytes,
    rows: profile.rowCount,
    columns: profile.columnCount,
    qualityScore: profile.qualityBreakdown.overallScore,
    selectedObjective,
    businessContext: businessContext?.trim() || undefined,
    primaryObjectiveDetected,
    recommendedBestAlgorithm,
    profileSummary: compactProfile,
    aiReport,
    savedSampleRows: saveSampleRows ? sampleRows.slice(0, 20) : undefined,
    createdAtIso: nowIso,
  };
}

export async function listUserAnalyses(uid: string): Promise<StoredAnalysisRecord[]> {
  const path = `users/${uid}/analyses`;
  try {
    const q = query(
      collection(db, 'users', uid, 'analyses'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StoredAnalysisRecord);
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

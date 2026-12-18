import { Injectable, inject } from '@angular/core';
import { Firestore, collectionData } from '@angular/fire/firestore';
import { Auth } from '@angular/fire/auth';
import {
  collection,
  addDoc,
  query,
  orderBy,
  where,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  increment,
  arrayUnion,
  Timestamp
} from 'firebase/firestore';
import { Observable } from 'rxjs';
import { SgrReport, ReportStatus } from '../models/sgr-report.model';

@Injectable({
  providedIn: 'root'
})
export class SgrReportService {
  private firestore = inject(Firestore);
  private auth = inject(Auth);
  private reportsCollection = collection(this.firestore, 'sgrReports');

  // Citirea raportărilor este permisă oricui (inclusiv nelogat)
  getLiveReports(): Observable<SgrReport[]> {
    const q = query(this.reportsCollection, orderBy('createdAt', 'desc'));
    return collectionData(q, { idField: 'id' }) as Observable<SgrReport[]>;
  }

  // Trimitere raportare SGR — doar pentru utilizatori autentificați
  async submitReport(data: {
    pointId: string;
    pointName: string;
    userId: string;
    userName: string;
    status: ReportStatus;
    bottlesCount?: number;
    comment?: string;
  }): Promise<void> {
    const currentUser = this.auth.currentUser;
    if (!currentUser || currentUser.uid !== data.userId) {
      throw new Error('Trebuie să fii autentificat pentru a trimite o raportare.');
    }

    if (!data.pointId) {
      throw new Error('Punctul de colectare este obligatoriu.');
    }
    if (data.bottlesCount !== undefined && (data.bottlesCount < 0 || data.bottlesCount > 500)) {
      throw new Error('Numărul de ambalaje trebuie să fie între 0 și 500.');
    }

    const fifteenMinutesAgo = Date.now() - 15 * 60 * 1000;
    const userReportsQuery = query(
      this.reportsCollection,
      where('userId', '==', data.userId)
    );
    const userDocs = await getDocs(userReportsQuery);
    const hasRecentReport = userDocs.docs.some((docSnap) => {
      const report = docSnap.data() as SgrReport;
      if (report.pointId !== data.pointId || !report.createdAt) return false;
      const createdTime = report.createdAt.toDate
        ? report.createdAt.toDate().getTime()
        : new Date(report.createdAt).getTime();
      return createdTime >= fifteenMinutesAgo;
    });

    if (hasRecentReport) {
      throw new Error('Ai trimis deja o raportare pentru acest punct în ultimele 15 minute.');
    }

    const now = new Date();
    const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    const newReport: SgrReport = {
      pointId: data.pointId,
      pointName: data.pointName,
      userId: data.userId,
      userName: data.userName,
      status: data.status,
      bottlesCount: data.bottlesCount || 0,
      comment: data.comment?.trim() || '',
      createdAt: Timestamp.fromDate(now),
      expiresAt: Timestamp.fromDate(twoHoursLater),
      confirmationsCount: 1,
      confirmedBy: [data.userId],
      isValidated: false
    };

    await addDoc(this.reportsCollection, newReport);

    const userRef = doc(this.firestore, `users/${data.userId}`);
    await updateDoc(userRef, {
      points: increment(10)
    });
  }

  // Confirmare raportare — doar pentru utilizatori autentificați
  async confirmReport(report: SgrReport, currentUserId: string): Promise<void> {
    const currentUser = this.auth.currentUser;
    if (!currentUser || currentUser.uid !== currentUserId) {
      throw new Error('Trebuie să fii autentificat pentru a confirma o raportare.');
    }

    if (!report.id) return;

    if (report.userId === currentUserId) {
      throw new Error('Nu îți poți confirma propria raportare.');
    }

    if (report.confirmedBy?.includes(currentUserId)) {
      throw new Error('Ai confirmat deja această raportare.');
    }

    const reportRef = doc(this.firestore, `sgrReports/${report.id}`);
    const newCount = report.confirmationsCount + 1;
    const extendedValidity = new Date(Date.now() + 30 * 60 * 1000);

    await updateDoc(reportRef, {
      confirmationsCount: increment(1),
      confirmedBy: arrayUnion(currentUserId),
      isValidated: newCount >= 3,
      expiresAt: Timestamp.fromDate(extendedValidity)
    });
  }

  // Verifică dacă o raportare mai este valabilă
  isReportValid(report: SgrReport): boolean {
    if (!report.expiresAt) return true;
    const expiryDate = report.expiresAt.toDate ? report.expiresAt.toDate() : new Date(report.expiresAt);
    return expiryDate.getTime() > Date.now();
  }

  // Verifică dacă au trecut peste 5 minute de la expirare și o șterge din Firestore
  async cleanupExpiredReports(reports: SgrReport[]): Promise<void> {
    const fiveMinutesMs = 5 * 60 * 1000;
    const now = Date.now();

    for (const report of reports) {
      if (!report.id || !report.expiresAt) continue;
      const expiryTime = report.expiresAt.toDate
        ? report.expiresAt.toDate().getTime()
        : new Date(report.expiresAt).getTime();

      if (now >= expiryTime + fiveMinutesMs) {
        try {
          const reportRef = doc(this.firestore, `sgrReports/${report.id}`);
          await deleteDoc(reportRef);
        } catch {
          // Ignorăm dacă a fost deja ștearsă de alt client
        }
      }
    }
  }
}
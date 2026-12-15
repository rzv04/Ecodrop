import { Injectable, inject } from '@angular/core';
import { Firestore, collectionData } from '@angular/fire/firestore';
import {
  collection,
  addDoc,
  query,
  orderBy,
  where,
  getDocs,
  doc,
  updateDoc,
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
  private reportsCollection = collection(this.firestore, 'sgrReports');

  getLiveReports(): Observable<SgrReport[]> {
    const q = query(this.reportsCollection, orderBy('createdAt', 'desc'));
    return collectionData(q, { idField: 'id' }) as Observable<SgrReport[]>;
  }

  async submitReport(data: {
    pointId: string;
    pointName: string;
    userId: string;
    userName: string;
    status: ReportStatus;
    bottlesCount?: number;
    comment?: string;
  }): Promise<void> {
    if (!data.pointId || !data.userId) {
      throw new Error('Punctul de colectare și utilizatorul sunt obligatorii.');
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
      confirmedBy: [data.userId], // Autorul este înregistrat din start
      isValidated: false
    };

    await addDoc(this.reportsCollection, newReport);

    const userRef = doc(this.firestore, `users/${data.userId}`);
    await updateDoc(userRef, {
      points: increment(10)
    });
  }

  // Confirmare unică și doar de către alt utilizator decât autorul
  async confirmReport(report: SgrReport, currentUserId: string): Promise<void> {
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

  isReportValid(report: SgrReport): boolean {
    if (!report.expiresAt) return true;
    const expiryDate = report.expiresAt.toDate ? report.expiresAt.toDate() : new Date(report.expiresAt);
    return expiryDate.getTime() > Date.now();
  }
}
import { Injectable, inject } from '@angular/core';
import {
  Auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  user,
  updateProfile,
  User
} from '@angular/fire/auth';
import { Firestore, doc, setDoc, getDoc } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { UserProfile } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private auth = inject(Auth);
  private firestore = inject(Firestore);

  // Observable cu utilizatorul curent autentificat
  currentUser$: Observable<User | null> = user(this.auth);

  // Înregistrare cu Email, Parolă și Nume
  async register(email: string, password: string, displayName: string): Promise<void> {
    const credential = await createUserWithEmailAndPassword(this.auth, email, password);
    await updateProfile(credential.user, { displayName });
    await this.createUserProfile(credential.user, displayName);
  }

  // Autentificare cu Email și Parolă
  async login(email: string, password: string): Promise<void> {
    await signInWithEmailAndPassword(this.auth, email, password);
  }

  // Autentificare cu contul Google
  async loginWithGoogle(): Promise<void> {
    const provider = new GoogleAuthProvider();
    const credential = await signInWithPopup(this.auth, provider);
    
    // Verificăm dacă utilizatorul există deja în Firestore; dacă nu, îi creăm profilul
    const userRef = doc(this.firestore, `users/${credential.user.uid}`);
    const snapshot = await getDoc(userRef);
    if (!snapshot.exists()) {
      await this.createUserProfile(credential.user, credential.user.displayName || 'Utilizator EcoDrop');
    }
  }

  // Deconectare
  async logout(): Promise<void> {
    await signOut(this.auth);
  }

  // Salvare profil în colecția "users" din Firestore
  private async createUserProfile(firebaseUser: User, displayName: string): Promise<void> {
    const userRef = doc(this.firestore, `users/${firebaseUser.uid}`);
    const profile: UserProfile = {
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      displayName,
      role: 'user',
      points: 0,
      createdAt: new Date()
    };
    await setDoc(userRef, profile);
  }
}
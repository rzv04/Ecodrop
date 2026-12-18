import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: '../../pages/auth/auth.css',
})
export class Register {
  private authService = inject(AuthService);
  private router = inject(Router);
  protected readonly reportPoint = inject(ActivatedRoute).snapshot.queryParamMap.get('point');

  displayName = '';
  email = '';
  password = '';
  errorMessage = signal('');

  async onRegister() {
    this.errorMessage.set('');
    try {
      await this.authService.register(this.email, this.password, this.displayName);
      await this.continueAfterAuthentication();
    } catch {
      this.errorMessage.set(
        'Eroare la înregistrare. Verifică parola (minim 6 caractere) sau emailul.',
      );
    }
  }

  async onGoogleSignup() {
    this.errorMessage.set('');
    try {
      await this.authService.loginWithGoogle();
      await this.continueAfterAuthentication();
    } catch {
      this.errorMessage.set('Conectarea cu Google nu a reușit. Încearcă din nou.');
    }
  }

  private continueAfterAuthentication() {
    return this.router.navigate(this.reportPoint ? ['/reports'] : ['/harta'], {
      queryParams: this.reportPoint ? { point: this.reportPoint } : undefined,
    });
  }
}

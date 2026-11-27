import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormField, form, maxLength, minLength, pattern, required, validate } from '@angular/forms/signals';
import { AppError } from '../../../core/errors/app-error';
import { TranslationKey } from '../../../core/i18n/es';
import { TPipe } from '../../../core/i18n/t-pipe';
import { TranslationService } from '../../../core/i18n/translation-service';
import { SettingsStore } from '../../../core/settings/settings-store';
import { DEFAULT_THEME, resolveTheme } from '../../../core/theme/default-theme';
import { ThemeService } from '../../../core/theme/theme-service';
import { ButtonComponent } from '../../../shared/ui/button/button';
import { ColorInputComponent } from '../../../shared/ui/color-input/color-input';
import { HEX_COLOR } from '../../../shared/ui/color-input/color-presets';
import { PasswordInputComponent } from '../../../shared/ui/password-input/password-input';
import { AdminRepository } from '../infrastructure/admin-repository';
import { BrandSettingsUpdate } from '../infrastructure/settings-admin';
import { AdminNavComponent } from './admin-nav';
import { ImageInputComponent } from './image-input';

interface SettingsFormModel {
  brandName: string;
  whatsappNumber: string;
  logoUrl: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  vibe: string;
}

// Available storefront animation "vibes" (see styles.css).
const VIBES = ['elegant', 'playful', 'bold'] as const;

// Display order for the editable theme tokens.
const THEME_FIELDS: string[] = [
  'primary',
  'primary-strong',
  'primary-fg',
  'accent',
  'accent-strong',
  'accent-fg',
  'surface',
  'surface-2',
  'muted',
  'fg',
  'fg-muted',
  'ring',
];

const PASSWORD_ERROR_KEYS: Record<string, TranslationKey> = {
  'password.current_incorrect': 'admin.password.error.current_incorrect',
  'password.same_as_current': 'admin.password.error.same_as_current',
  'password.too_short': 'admin.password.error.too_short',
  'password.too_long': 'admin.password.error.too_long',
  'password.weak': 'admin.password.error.weak',
};

@Component({
  selector: 'app-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormField,
    ButtonComponent,
    AdminNavComponent,
    ImageInputComponent,
    PasswordInputComponent,
    ColorInputComponent,
    TPipe,
  ],
  template: `
    <div class="mx-auto max-w-3xl px-4 py-6">
      <app-admin-nav />
      <h1 class="mt-6 text-2xl font-bold text-fg">{{ 'admin.settings' | t }}</h1>

      <!-- Brand -->
      <section class="mt-6 rounded-lg border border-muted bg-surface p-4">
        <h2 class="text-sm font-bold text-fg">{{ 'admin.settingsBrand' | t }}</h2>
        <div class="mt-4 space-y-4">
          <div>
            <label for="brandName" class="text-sm font-medium text-fg">{{ 'admin.brandName' | t }}</label>
            <input id="brandName" [formField]="settingsForm.brandName" [class]="inputClass" />
          </div>
          <div>
            <label for="whatsapp" class="text-sm font-medium text-fg">{{ 'admin.whatsappNumber' | t }}</label>
            <input id="whatsapp" inputmode="numeric" [formField]="settingsForm.whatsappNumber" [class]="inputClass" />
            <p class="mt-1 text-xs text-fg-muted">{{ 'admin.whatsappHint' | t }}</p>
          </div>
          <app-image-input
            [label]="'admin.logoUrl' | t"
            [value]="settingsForm.logoUrl().value()"
            (valueChange)="setLogo($event)"
          />
        </div>
      </section>

      <!-- Hero -->
      <section class="mt-6 rounded-lg border border-muted bg-surface p-4">
        <h2 class="text-sm font-bold text-fg">{{ 'admin.settingsHero' | t }}</h2>
        <div class="mt-4 space-y-4">
          <div>
            <label for="heroTitle" class="text-sm font-medium text-fg">{{ 'admin.heroTitle' | t }}</label>
            <input id="heroTitle" [formField]="settingsForm.heroTitle" [class]="inputClass" />
          </div>
          <div>
            <label for="heroSubtitle" class="text-sm font-medium text-fg">{{ 'admin.heroSubtitle' | t }}</label>
            <input id="heroSubtitle" [formField]="settingsForm.heroSubtitle" [class]="inputClass" />
          </div>
          <app-image-input
            [label]="'admin.heroImageUrl' | t"
            [value]="settingsForm.heroImageUrl().value()"
            (valueChange)="setHeroImage($event)"
          />
        </div>
      </section>

      <!-- Animation vibe -->
      <section class="mt-6 rounded-lg border border-muted bg-surface p-4">
        <h2 class="text-sm font-bold text-fg">{{ 'admin.settingsVibe' | t }}</h2>
        <p class="mt-1 text-xs text-fg-muted">{{ 'admin.settingsVibeHint' | t }}</p>
        <div class="mt-3 flex flex-wrap gap-2">
          @for (vibe of vibes; track vibe) {
            <button
              type="button"
              (click)="setVibe(vibe)"
              [class]="vibeButtonClass(model().vibe === vibe)"
            >
              {{ vibeLabel(vibe) }}
            </button>
          }
        </div>
      </section>

      <!-- Theme colors -->
      <section class="mt-6 rounded-lg border border-muted bg-surface p-4">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-bold text-fg">{{ 'admin.settingsTheme' | t }}</h2>
          <button type="button" (click)="restoreDefaults()" class="text-xs font-medium text-primary-strong hover:underline">
            {{ 'admin.restoreDefaults' | t }}
          </button>
        </div>
        <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          @for (field of themeFields; track field) {
            <div class="flex items-center justify-between gap-3 rounded-md border border-muted/60 bg-surface-2 px-3 py-2">
              <span class="text-sm text-fg">{{ label(field) }}</span>
              <div class="w-40">
                <app-color-input
                  [value]="themeTokens()[field]"
                  (valueChange)="setToken(field, $event)"
                />
              </div>
            </div>
          }
        </div>
      </section>

      <!-- Change password -->
      <section class="mt-6 rounded-lg border border-muted bg-surface p-4">
        <h2 class="text-sm font-bold text-fg">{{ 'admin.password.section' | t }}</h2>
        <p class="mt-1 text-xs text-fg-muted">{{ 'admin.password.rules' | t }}</p>
        <div class="mt-4 space-y-4">
          <div>
            <label for="currentPassword" class="text-sm font-medium text-fg">{{ 'admin.password.current' | t }}</label>
            <app-password-input
              class="mt-1 block"
              inputId="currentPassword"
              autocomplete="current-password"
              [formField]="passwordForm.currentPassword"
            />
          </div>
          <div>
            <label for="newPassword" class="text-sm font-medium text-fg">{{ 'admin.password.new' | t }}</label>
            <app-password-input
              class="mt-1 block"
              inputId="newPassword"
              autocomplete="new-password"
              [formField]="passwordForm.newPassword"
            />
            @if (passwordForm.newPassword().touched() && passwordForm.newPassword().invalid()) {
              <p class="mt-1 text-xs text-danger">{{ 'admin.password.weak' | t }}</p>
            }
          </div>
          <div>
            <label for="confirmPassword" class="text-sm font-medium text-fg">{{ 'admin.password.confirm' | t }}</label>
            <app-password-input
              class="mt-1 block"
              inputId="confirmPassword"
              autocomplete="new-password"
              [formField]="passwordForm.confirmPassword"
            />
            @if (passwordForm.confirmPassword().touched() && passwordForm.confirmPassword().invalid()) {
              <p class="mt-1 text-xs text-danger">{{ 'admin.password.mismatch' | t }}</p>
            }
          </div>
          @if (passwordSuccess()) {
            <p class="text-sm text-success">{{ 'admin.password.success' | t }}</p>
          }
          @if (passwordError()) {
            <p class="text-sm text-danger">{{ passwordError() }}</p>
          }
          <app-button
            [loading]="passwordSubmitting()"
            [disabled]="passwordForm().invalid()"
            (click)="submitPassword()"
          >
            {{ 'admin.password.submit' | t }}
          </app-button>
        </div>
      </section>

      @if (savedMessage()) {
        <p class="mt-4 text-sm text-success">{{ savedMessage() }}</p>
      }
      @if (errorMessage()) {
        <p class="mt-4 text-sm text-danger">{{ errorMessage() }}</p>
      }

      <div class="mt-6">
        <app-button [loading]="submitting()" [disabled]="settingsForm().invalid()" (click)="submit()">
          {{ 'admin.save' | t }}
        </app-button>
      </div>
    </div>
  `,
})
export class SettingsPage implements OnInit {
  private readonly repository = inject(AdminRepository);
  private readonly theme = inject(ThemeService);
  private readonly settingsStore = inject(SettingsStore);
  private readonly translations = inject(TranslationService);

  protected readonly themeFields = THEME_FIELDS;
  protected readonly vibes = VIBES;
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly savedMessage = signal<string | null>(null);
  protected readonly inputClass =
    'mt-1 w-full rounded-md border border-muted bg-surface-2 px-3 py-2.5 text-sm text-fg focus-visible:border-primary-strong';

  protected readonly themeTokens = signal<Record<string, string>>({ ...DEFAULT_THEME });

  protected readonly model = signal<SettingsFormModel>({
    brandName: '',
    whatsappNumber: '',
    logoUrl: '',
    heroTitle: '',
    heroSubtitle: '',
    heroImageUrl: '',
    vibe: 'elegant',
  });

  protected readonly settingsForm = form(this.model, (path) => {
    required(path.brandName);
    required(path.whatsappNumber);
    pattern(path.whatsappNumber, /^\d+$/, { message: 'admin.whatsappHint' });
  });

  protected readonly passwordSubmitting = signal(false);
  protected readonly passwordSuccess = signal(false);
  protected readonly passwordError = signal<string | null>(null);

  private readonly passwordModel = signal({ currentPassword: '', newPassword: '', confirmPassword: '' });

  // Mirrors the server policy (min 10, upper + lower + number); the server is the authority.
  protected readonly passwordForm = form(this.passwordModel, (path) => {
    required(path.currentPassword);
    required(path.newPassword);
    minLength(path.newPassword, 10);
    maxLength(path.newPassword, 128);
    pattern(path.newPassword, /^(?=.*\p{Ll})(?=.*\p{Lu})(?=.*\d).+$/u);
    required(path.confirmPassword);
    validate(path.confirmPassword, ({ value, valueOf }) =>
      value() === valueOf(path.newPassword) ? undefined : { kind: 'mismatch' },
    );
  });

  submitPassword(): void {
    if (this.passwordForm().invalid()) {
      return;
    }

    this.passwordSubmitting.set(true);
    this.passwordSuccess.set(false);
    this.passwordError.set(null);

    const { currentPassword, newPassword } = this.passwordModel();
    this.repository.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.passwordSubmitting.set(false);
        this.passwordSuccess.set(true);
        this.passwordModel.set({ currentPassword: '', newPassword: '', confirmPassword: '' });
      },
      error: (error: AppError) => {
        this.passwordSubmitting.set(false);
        this.passwordError.set(
          error.status === 429
            ? this.translations.t('admin.password.tooMany')
            : this.translations.t(PASSWORD_ERROR_KEYS[error.code ?? ''] ?? 'admin.password.error.generic'),
        );
      },
    });
  }

  ngOnInit(): void {
    this.repository.getSettings().subscribe({
      next: (brand) => {
        this.model.set({
          brandName: brand.brandName,
          whatsappNumber: brand.whatsappNumber,
          logoUrl: brand.logoUrl,
          heroTitle: brand.hero.title ?? '',
          heroSubtitle: brand.hero.subtitle ?? '',
          heroImageUrl: brand.hero.imageUrl ?? '',
          vibe: brand.vibe || 'elegant',
        });
        this.themeTokens.set(resolveTheme(brand.themeTokens));
      },
      error: (error: AppError) => this.errorMessage.set(error.title),
    });
  }

  label(tokenKey: string): string {
    return this.translations.t(`theme.${tokenKey}` as TranslationKey);
  }

  asValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  setToken(tokenKey: string, value: string): void {
    // Only complete hex colors are applied, so typing never breaks the live preview.
    if (!HEX_COLOR.test(value)) {
      return;
    }
    this.themeTokens.update((tokens) => ({ ...tokens, [tokenKey]: value }));
    this.theme.apply(this.themeTokens()); // live preview across the app
  }

  restoreDefaults(): void {
    this.themeTokens.set({ ...DEFAULT_THEME });
    this.theme.resetToDefaults();
  }

  vibeLabel(vibe: string): string {
    return this.translations.t(`admin.vibe.${vibe}` as TranslationKey);
  }

  vibeButtonClass(selected: boolean): string {
    return [
      'cursor-pointer rounded-md border px-3 py-1.5 text-sm font-medium',
      selected ? 'border-primary-strong bg-primary/20 text-fg' : 'border-muted bg-surface-2 text-fg-muted hover:text-fg',
    ].join(' ');
  }

  setVibe(vibe: string): void {
    this.model.update((current) => ({ ...current, vibe }));
    this.theme.applyVibe(vibe); // live preview across the app
  }

  setLogo(url: string): void {
    this.model.update((current) => ({ ...current, logoUrl: url }));
  }

  setHeroImage(url: string): void {
    this.model.update((current) => ({ ...current, heroImageUrl: url }));
  }

  submit(): void {
    if (this.settingsForm().invalid()) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.savedMessage.set(null);

    const values = this.model();
    const request: BrandSettingsUpdate = {
      brandName: values.brandName,
      whatsappNumber: values.whatsappNumber,
      logoUrl: values.logoUrl.trim(),
      defaultLocale: 'es',
      themeTokens: this.themeTokens(),
      heroTitle: values.heroTitle.trim() || null,
      heroSubtitle: values.heroSubtitle.trim() || null,
      heroImageUrl: values.heroImageUrl.trim() || null,
      vibe: values.vibe,
    };

    this.repository.updateSettings(request).subscribe({
      next: () => {
        this.submitting.set(false);
        this.savedMessage.set(this.translations.t('admin.settingsSaved'));
        void this.settingsStore.load(); // re-sync brand/theme across the storefront
      },
      error: (error: AppError) => {
        this.submitting.set(false);
        this.errorMessage.set(error.detail ?? error.title);
      },
    });
  }
}

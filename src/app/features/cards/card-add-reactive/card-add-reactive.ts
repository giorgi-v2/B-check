import { Component, inject, signal } from '@angular/core';
import {
  FormGroup,
  FormControl,
  ReactiveFormsModule,
  Validators,
  ValidatorFn,
  FormGroupDirective,
} from '@angular/forms';
import { CurrencyCode, Card } from '../../../data';
import { Router, ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { Cards, MAX_CARDS } from '../cards';
import { CardsApiService } from '../cards-api.service';

const expirationDateValidator: ValidatorFn = (control) => {
  const date = control.value;
  if (!date) {
    return null;
  }

  if (typeof date !== 'string' || !/^\d{4,}-(0[1-9]|1[0-2])$/.test(date)) {
    return { expiredCard: true };
  }

  const [year, month] = date.split('-').map(Number);
  const now = new Date();
  const expired = year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1);

  if (expired) {
    return { expiredCard: true };
  }

  return null;
};

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-card-add-reactive',
  styleUrl: './card-add-reactive.scss',
  templateUrl: './card-add-reactive.html',
})
export class CardAddReactive {
  protected readonly cardForm = new FormGroup({
    cardName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/)],
    }),
    cardNumber: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{4} ?\d{4} ?\d{4} ?\d{4}$/)],
    }),
    cardCvv: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{3}$/)],
    }),
    cardExpirationDate: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, expirationDateValidator],
    }),
    cardBalance: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)],
    }),
    cardCurrency: new FormControl<CurrencyCode>('GEL', { nonNullable: true }),
    cardProvider: new FormControl<Card['provider']>('BOG', { nonNullable: true }),
    cardType: new FormControl<Card['type']>('visa', { nonNullable: true }),
  });
  private readonly cardsService = inject(Cards);
  private readonly cardsApi = inject(CardsApiService);
  private readonly maxCards = inject(MAX_CARDS);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly saving = signal(false);
  protected readonly loading = signal(true);
  protected readonly saveError = signal('');
  protected readonly loadError = signal('');

  protected readonly editId = this.route.snapshot.paramMap.get('id');

  private existingCard?: Card;
  private initialValues = this.cardForm.getRawValue();

  constructor() {
    this.cardsService.initialLoad$.pipe(finalize(() => this.loading.set(false))).subscribe({
      next: () => {
        if (!this.editId) {
          return;
        }

        const card = this.cardsService.cards().find((card) => String(card.id) === this.editId);

        if (!card) {
          this.loadError.set('Card not found.');
          return;
        }

        this.existingCard = card;

        this.cardForm.patchValue({
          cardName: card.name,
          cardNumber: card.cardNumber,
          cardCvv: card.cvv,
          cardExpirationDate: card.expirationDate.toISOString().slice(0, 7),
          cardBalance: card.accounts[0]?.amount ?? 0,
          cardCurrency: card.accounts[0]?.currency ?? 'GEL',
          cardProvider: card.provider,
          cardType: card.type,
        });

        this.initialValues = this.cardForm.getRawValue();
      },
      error: () => {
        this.loadError.set('Could not load cards.');
      },
    });
  }

  protected submitCard(): void {
    if (this.saving() || this.loading() || this.loadError()) {
      return;
    }

    this.saveError.set('');

    if (this.cardForm.invalid) {
      this.cardForm.markAllAsTouched();
      return;
    }

    if (!this.existingCard && this.cardsService.cardCount() >= this.maxCards) {
      this.saveError.set(`Maximum ${this.maxCards} cards allowed.`);
      return;
    }

    const form = this.cardForm.getRawValue();
    const accounts = this.existingCard?.accounts ?? [];

    let newId = Date.now();

    for (const card of this.cardsService.cards()) {
      if (card.id >= newId) {
        newId = card.id + 1;
      }
    }

    const card: Card = {
      id: this.existingCard?.id ?? newId,
      name: form.cardName.trim(),
      provider: form.cardProvider,
      type: form.cardType,
      cardNumber: form.cardNumber,
      cardHolder: this.existingCard?.cardHolder ?? 'Alex Dune',
      expirationDate: new Date(form.cardExpirationDate),
      cvv: form.cardCvv,
      accounts: [
        {
          id: accounts[0]?.id ?? 1,
          amount: form.cardBalance,
          currency: form.cardCurrency,
        },
        ...accounts.slice(1),
      ],
    };

    this.saving.set(true);

    const request = this.existingCard ? this.cardsApi.update(card) : this.cardsApi.create(card);

    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (savedCard) => {
        if (this.existingCard) {
          this.cardsService.updateCard(savedCard);
        } else {
          this.cardsService.addCard(savedCard);
        }

        alert('Card saved successfully.');

        void this.router.navigate(['/my-cards', savedCard.id]);
      },
      error: () => {
        this.saveError.set('Could not save the card. Please try again.');
      },
    });
  }

  protected resetForm(form: FormGroupDirective): void {
    form.resetForm(this.initialValues);
    this.saveError.set('');
  }
}

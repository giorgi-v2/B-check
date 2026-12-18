import { Component, inject, signal } from '@angular/core';
import { form, FormField, required, pattern, min, validate } from '@angular/forms/signals';
import { CurrencyCode, Card } from '../../../data';
import { Router, ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { Cards, MAX_CARDS } from '../cards';
import { CardsApiService } from '../cards-api.service';

interface CardFormModel {
  cardName: string;
  cardNumber: string;
  cardCvv: string;
  cardExpirationDate: string;
  cardBalance: number | null;
  cardCurrency: CurrencyCode;
  cardProvider: Card['provider'];
  cardType: Card['type'];
}

const initialCard: CardFormModel = {
  cardName: '',
  cardNumber: '',
  cardCvv: '',
  cardExpirationDate: '',
  cardBalance: 0,
  cardCurrency: 'GEL',
  cardProvider: 'BOG',
  cardType: 'visa',
};

@Component({
  imports: [FormField],
  selector: 'app-card-add-signal',
  styleUrl: './card-add-signal.scss',
  templateUrl: './card-add-signal.html',
})
export class CardAddSignal {
  private readonly cardModel = signal<CardFormModel>({ ...initialCard });

  protected readonly cardForm = form(this.cardModel, (path) => {
    required(path.cardName);
    pattern(path.cardName, /\S/);
    required(path.cardNumber);
    pattern(path.cardNumber, /^\d{4} ?\d{4} ?\d{4} ?\d{4}$/);
    required(path.cardCvv);
    pattern(path.cardCvv, /^\d{3}$/);
    required(path.cardBalance);
    min(path.cardBalance, 0);
    required(path.cardExpirationDate);

    validate(path.cardExpirationDate, ({ value }) => {
      const date = value();
      if (!date) {
        return undefined;
      }

      const [year, month] = date.split('-').map(Number);
      const now = new Date();
      const validFormat = /^\d{4,}-(0[1-9]|1[0-2])$/.test(date);
      const expired = year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1);

      if (!validFormat || expired) {
        return { kind: 'expiredCard', message: 'Enter a valid expiration month that is not in the past.' };
      }

      return undefined;
    });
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
  private initialValues = { ...initialCard };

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
        this.initialValues = {
          cardName: card.name,
          cardNumber: card.cardNumber,
          cardCvv: card.cvv,
          cardExpirationDate: card.expirationDate.toISOString().slice(0, 7),
          cardBalance: card.accounts[0]?.amount ?? 0,
          cardCurrency: card.accounts[0]?.currency ?? 'GEL',
          cardProvider: card.provider,
          cardType: card.type,
        };
        this.cardModel.set({ ...this.initialValues });
      },
      error: () => this.loadError.set('Could not load cards.'),
    });
  }

  protected submitCard(event: Event): void {
    event.preventDefault();
    if (this.saving() || this.loading() || this.loadError()) {
      return;
    }

    this.saveError.set('');
    this.cardForm().markAsTouched();
    if (this.cardForm().invalid()) {
      return;
    }

    if (!this.existingCard && this.cardsService.cardCount() >= this.maxCards) {
      this.saveError.set(`Maximum ${this.maxCards} cards allowed.`);
      return;
    }

    const form = this.cardModel();
    if (form.cardBalance === null) {
      return;
    }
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
      error: () => this.saveError.set('Could not save the card. Please try again.'),
    });
  }

  protected resetForm(): void {
    this.cardForm().reset({ ...this.initialValues });
    this.saveError.set('');
  }
}

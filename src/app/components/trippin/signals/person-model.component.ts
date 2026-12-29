import { JsonPipe } from '@angular/common';
import { Component, computed, effect, input, signal, untracked } from '@angular/core';
import { Observable } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { Person, PersonGender, PersonModel, Trip, TripModel } from '../../../trip-pin';

/** Reads the attributes of a model as signals, and writes them with plain assignments. */
@Component({
  selector: 'trip-person-model',
  standalone: true,
  imports: [ButtonModule, InputTextModule, JsonPipe],
  template: `
    <div class="flex flex-wrap gap-2 mb-3">
      <p-button size="small" label="Fetch" (onClick)="run(person().fetch())" [disabled]="person().loading()" />
      <p-button size="small" label="Fetch trips" (onClick)="run(person().Trips$())" [disabled]="person().loading()" />
      <p-button size="small" severity="secondary" label="Reset" (onClick)="person().reset()" />
      <p-button size="small" severity="success" label="Save" (onClick)="run(person().save({ method: 'modify' }))"
        [disabled]="!person().isModified() || person().loading()" />
    </div>

    <dl class="grid grid-cols-[auto_1fr] gap-x-4 text-sm mb-3">
      <dt>computed: full name</dt><dd data-testid="model-name">{{ fullName() }}</dd>
      <dt>loading()</dt><dd data-testid="model-loading">{{ person().loading() }}</dd>
      <dt>revision()</dt><dd data-testid="model-revision">{{ person().revision() }}</dd>
      <dt>isModified()</dt><dd data-testid="model-modified">{{ person().isModified() }}</dd>
      <dt>annots().etag</dt><dd class="break-all">{{ person().annots().etag ?? '-' }}</dd>
    </dl>

    @if (error(); as message) {
      <p class="text-red-600 text-sm" role="alert">{{ message }}</p>
    }

    <div class="grid grid-cols-[auto_1fr] items-center gap-2 mb-3">
      <label for="signals-first">FirstName</label>
      <input id="signals-first" pInputText [value]="person().FirstName ?? ''" (input)="person().FirstName = text($event)" />
      <label for="signals-last">LastName</label>
      <input id="signals-last" pInputText [value]="person().LastName ?? ''" (input)="person().LastName = text($event)" />
      <label for="signals-gender">Gender</label>
      <select id="signals-gender" class="border p-2" (change)="person().Gender = +text($event)">
        @for (gender of genders; track gender) {
          <option [value]="gender" [selected]="gender === person().Gender">{{ Gender[gender] }}</option>
        }
      </select>
    </div>

    <h3 class="font-semibold">Trips (nested collection)</h3>
    <p class="text-sm">computed: total budget = <span data-testid="model-budget">{{ budget() }}</span></p>
    <ul class="text-sm">
      @for (trip of person().Trips?.models() ?? []; track trip) {
        <li>
          {{ trip.Name }}: {{ trip.Budget }}
          <button type="button" class="underline cursor-pointer" (click)="raise(trip)">+100</button>
          {{ trip.isModified() ? '(modified)' : '' }}
        </li>
      } @empty {
        <li>Not loaded</li>
      }
    </ul>

    <h3 class="font-semibold mt-3">effect() log</h3>
    <ol class="text-xs font-mono" data-testid="model-log">
      @for (line of log(); track $index) { <li>{{ line }}</li> }
    </ol>

    <details class="text-xs mt-3">
      <summary>toEntity(&#123; changes_only: true &#125;)</summary>
      <pre data-testid="model-changes">{{ changes() | json }}</pre>
    </details>
  `,
})
export class PersonModelComponent {
  person = input.required<PersonModel<Person>>();

  Gender = PersonGender;
  genders = [PersonGender.Male, PersonGender.Female, PersonGender.Unknown];
  error = signal<string | null>(null);
  log = signal<string[]>([]);

  fullName = computed(() => `${this.person().FirstName} ${this.person().LastName}`);
  changes = computed(() => this.person().toEntity({ changes_only: true }));
  /** Follows the nested models: person -> Trips -> Budget of each trip. */
  budget = computed(
    () => this.person().Trips?.reduce((total, trip) => total + (trip.Budget ?? 0), 0) ?? 0,
  );

  constructor() {
    // The changes of the nested models also increase the revision of the person
    let runs = 0;
    effect(() => {
      const person = this.person();
      const line = `#${++runs} ${person.UserName} revision=${person.revision()} "${this.fullName()}"`;
      untracked(() => this.log.update((log) => [line, ...log].slice(0, 6)));
    });
    effect(() => {
      this.person();
      this.error.set(null);
    });
  }

  text(event: Event) {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  raise(trip: TripModel<Trip>) {
    trip.Budget = (trip.Budget ?? 0) + 100;
  }

  run(obs$: Observable<unknown>) {
    this.error.set(null);
    obs$.subscribe({ error: (e) => this.error.set(e?.message ?? String(e)) });
  }
}

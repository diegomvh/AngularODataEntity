import { Component, computed, effect, model, signal, untracked } from '@angular/core';
import { Observable } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { Person, PersonCollection, PersonGender, PersonModel } from '../../../trip-pin';

const PAGE = 5;

/**
 * The collection is a plain (not signal) field: `models()`, `length`, `loading()`, `annots()`,
 * `revision()` and `isModified()` are tracked by the template, by `computed` and by `effect`.
 */
@Component({
  selector: 'trip-people-collection',
  standalone: true,
  imports: [ButtonModule],
  template: `
    <div class="flex flex-wrap gap-2 mb-3">
      <p-button size="small" label="Fetch" (onClick)="fetch()" [disabled]="people.loading()" />
      <p-button size="small" label="Fetch more" (onClick)="more()" [disabled]="people.loading()" />
      <p-button size="small" severity="secondary" label="Sort by name" (onClick)="sort()" />
      <p-button size="small" severity="secondary" label="Add (local)" (onClick)="add()" />
      <p-button size="small" severity="secondary" label="Reset" (onClick)="people.reset()" />
      <p-button size="small" severity="secondary" label="Clear" (onClick)="people.clear()" />
      <p-button size="small" severity="success" label="Save" (onClick)="save()"
        [disabled]="!people.isModified() || people.loading()" />
    </div>

    <dl class="grid grid-cols-[auto_1fr] gap-x-4 text-sm mb-3">
      <dt>length</dt><dd data-testid="col-length">{{ people.length }}</dd>
      <dt>loading()</dt><dd data-testid="col-loading">{{ people.loading() }}</dd>
      <dt>revision()</dt><dd data-testid="col-revision">{{ people.revision() }}</dd>
      <dt>isModified()</dt><dd data-testid="col-modified">{{ people.isModified() }}</dd>
      <dt>isSorted()</dt><dd>{{ people.isSorted() }}</dd>
      <!-- TripPin applies $top before $count, so this is the count of the page -->
      <dt>annots().count</dt><dd>{{ people.annots().count ?? '-' }}</dd>
      <dt>computed: by gender</dt>
      <dd data-testid="col-genders">
        @for (item of byGender(); track item.gender) { {{ item.gender }}: {{ item.count }}&ngsp; }
      </dd>
    </dl>

    @if (error(); as message) {
      <p class="text-red-600 text-sm" role="alert">{{ message }}</p>
    }

    <table class="w-full text-sm">
      <thead>
        <tr class="text-left"><th>UserName</th><th>Name</th><th>Gender</th><th>Modified</th><th></th></tr>
      </thead>
      <tbody>
        @for (person of people.models(); track person) {
          <tr class="border-t" [class.font-bold]="person === selected()">
            <td>
              <button type="button" class="underline cursor-pointer" (click)="selected.set(person)">
                {{ person.UserName }}
              </button>
            </td>
            <td>{{ person.FirstName }} {{ person.LastName }}</td>
            <td>{{ Gender[person.Gender] }}</td>
            <td>{{ person.isModified() ? 'yes' : '' }}</td>
            <td>
              <button type="button" class="underline cursor-pointer" (click)="remove(person)">Remove</button>
            </td>
          </tr>
        } @empty {
          <tr><td colspan="5">Empty</td></tr>
        }
      </tbody>
    </table>

    <h3 class="font-semibold mt-3">effect() log</h3>
    <ol class="text-xs font-mono" data-testid="col-log">
      @for (line of log(); track $index) { <li>{{ line }}</li> }
    </ol>
  `,
})
export class PeopleCollectionComponent {
  Gender = PersonGender;
  // Not from `PeopleService`: it finds the api by namespace, and once its metadata is loaded that is
  // `TripPinDynamic`, whose models don't have the generated members (`Trips$`, ...)
  people = new PersonCollection<Person, PersonModel<Person>>();
  selected = model<PersonModel<Person> | null>(null);
  error = signal<string | null>(null);
  log = signal<string[]>([]);

  /** Depends on the members of the collection and on the `Gender` of each one. */
  byGender = computed(() => {
    const counts = new Map<string, number>();
    for (const person of this.people.models()) {
      const gender = PersonGender[person.Gender] ?? 'None';
      counts.set(gender, (counts.get(gender) ?? 0) + 1);
    }
    return [...counts].map(([gender, count]) => ({ gender, count }));
  });

  constructor() {
    // Several changes in the same turn are coalesced in one execution
    let runs = 0;
    effect(() => {
      const line = `#${++runs} revision=${this.people.revision()} length=${this.people.length}`;
      untracked(() => this.log.update((log) => [line, ...log].slice(0, 6)));
    });
    // Unselect the person when it leaves the collection
    effect(() => {
      const selected = this.selected();
      if (selected !== null && !this.people.models().includes(selected)) this.selected.set(null);
    });
    this.fetch();
  }

  fetch() {
    this.run(this.people.fetchMany(PAGE, { remove: true, withCount: true }));
  }

  more() {
    this.run(this.people.fetchMany(PAGE, { withCount: true }));
  }

  sort() {
    this.people.sort([{ field: 'FirstName', order: 1 }]);
  }

  add() {
    const id = Date.now().toString(36);
    const person = new PersonModel<Person>({
      UserName: `demo${id}`,
      FirstName: 'Demo',
      LastName: id,
      Emails: [`${id}@example.com`],
      AddressInfo: [],
      Gender: PersonGender.Unknown,
    });
    this.run(this.people.add(person, { server: false }));
    this.selected.set(person);
  }

  /** Only marks the model as deleted, `save` sends the DELETE and `reset` restores it. */
  remove(person: PersonModel<Person>) {
    this.run(this.people.remove(person, { server: false }));
  }

  /** With `relModel` the pending changes are POST / PATCH / DELETE of the entities. */
  save() {
    this.run(this.people.save({ relModel: true, method: 'modify' }));
  }

  private run(obs$: Observable<unknown>) {
    this.error.set(null);
    obs$.subscribe({ error: (e) => this.error.set(e?.message ?? String(e)) });
  }
}

import type { NativeCalendar, StateStore, Book, Snapshot, Item, Person, AddressBook, CalendarReport, Transport } from './model';
export * from './model';
export * from './cache';
export * from './group';
export { Dav } from './dav';
export { parseEvent, eventData, parsePerson, personData, matchesPerson } from './formats';
export declare function accountKey(user: string, book: Book): string;
export declare function titleFor(book: Book): string;
export declare function newSnapshot(user: string, book: Book, cal: NativeCalendar): Snapshot;
export declare class CalendarSync {
    private user;
    private book;
    private cal;
    private store;
    private dav;
    private observed;
    constructor(user: string, book: Book, wire: Transport, cal: NativeCalendar, store: StateStore);
    create(state: Snapshot, title: string, when: string, minutes: number, uuid: string): Promise<void>;
    confirmDeletion(state: Snapshot, url: string): Promise<void>;
    private localVersion;
    localChanged(state: Snapshot): Promise<boolean>;
    run(state: Snapshot, enabled?: () => boolean): Promise<CalendarReport>;
}
export declare class Contacts {
    private book;
    private cache;
    private dav;
    constructor(book: Book, wire: Transport);
    items(): Item[];
    restore(items: Item[]): AddressBook;
    refresh(): Promise<AddressBook>;
    save(person: Person, uuid: string): Promise<string>;
    remove(url: string, etag: string): Promise<void>;
}

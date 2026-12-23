import type { NativeCalendar, StateStore, Book, Snapshot, Person, AddressBook, Report, Transport } from './model';
export * from './model';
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
    constructor(user: string, book: Book, wire: Transport, cal: NativeCalendar, store: StateStore);
    create(state: Snapshot, title: string, when: string, minutes: number, uuid: string): Promise<void>;
    confirmDeletion(state: Snapshot, url: string): Promise<void>;
    run(state: Snapshot): Promise<Report>;
}
export declare class Contacts {
    private book;
    private cache;
    private dav;
    constructor(book: Book, wire: Transport);
    refresh(): Promise<AddressBook>;
    save(person: Person, uuid: string): Promise<void>;
    remove(url: string, etag: string): Promise<void>;
}

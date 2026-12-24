export interface Book {
    url: string;
    title: string;
    color?: string;
    contacts: boolean;
    readOnly: boolean;
}
export interface Reply {
    status: number;
    text: string;
    etag: string;
    location: string;
}
export interface Transport {
    send(url: string, method: string, depth: string, body: string, match: string, mime: string): Promise<Reply>;
}
export interface Item {
    url: string;
    etag: string;
    body: string;
}
export interface Person {
    url: string;
    name: string;
    etag: string;
    family: string;
    given: string;
    company: string;
    job: string;
    nickname: string;
    birthday: string;
    note: string;
    photo: string;
    addresses: string[][];
    addressLabels: string[];
    websites: string[];
    phones: string[];
    emails: string[];
    phoneLabels: string[];
    emailLabels: string[];
}
export interface Appointment {
    id: number;
    uid: string;
    title: string;
    start: number;
    end: number;
    allDay: boolean;
    place: string;
    notes: string;
    repeat: string;
    reminder: number[];
    protectedFields: boolean;
}
export interface Binding {
    key: string;
    type: string;
    id: number;
}
export interface NativeCalendar {
    binding(): Binding;
    list(): Promise<Appointment[]>;
    insert(event: Appointment): Promise<number>;
    update(event: Appointment): Promise<void>;
    remove(id: number): Promise<void>;
}
export interface Link {
    url: string;
    etag: string;
    uid: string;
    id: number;
    base: string;
}
export interface Snapshot {
    key: string;
    calendarId: number;
    calendarType?: 'caldav' | 'local';
    links: Link[];
    pending: Link[];
}
export interface Report {
    pulled: number;
    pushed: number;
    skipped: number;
    conflicts: number;
    missing: number;
}
export interface CalendarReport extends Report {
    localRows: number;
    unlinkedRows: number;
    remoteUnsupported: number;
    editUnsupported: number;
    identifiedRows: number;
    protectedRows: number;
    invalidRows: number;
}
export interface StateStore {
    save(state: Snapshot): void;
    uuid(): string;
}
export interface AddressBook {
    people: Person[];
    skipped: number;
}

import type { Book, Person, Report } from './model';
import type { Cache } from './cache';
export declare const GROUP_TITLE = "HarborDAV \u00B7 iCloud";
export interface Member {
    id: number;
    key: string;
    person: Person;
}
export interface DeviceGroup extends SystemContacts {
    groupId: number;
}
export interface SystemContacts {
    list(): Promise<Member[]>;
    read(key: string, id: number): Promise<Member>;
    remove(member: Member): Promise<void>;
    add(person: Person): Promise<Member>;
    update(member: Member, person: Person): Promise<Member>;
}
export interface ContactWriter {
    save(person: Person, uuid: string): Promise<string>;
}
export declare function syncGroup(cache: Cache, user: string, book: Book, people: Person[], device: DeviceGroup, writer: ContactWriter): Promise<Report>;
export interface ContactDiff {
    id: string;
    paired: boolean;
    title: string;
    kind: string;
    status: string;
    phone: string[];
    cloud: string[];
    canUpload: boolean;
    canDownload: boolean;
    canMerge: boolean;
    canDelete: boolean;
    duplicateHint: string;
    conflicts: ContactConflict[];
}
export interface ContactConflict {
    key: string;
    label: string;
    phone: string;
    cloud: string;
}
export declare function compactPhone(value: string): string;
export declare function contactName(p: Person): string;
export declare class ContactReview {
    private cache;
    private book;
    private device;
    private changes;
    private scope;
    private legacy;
    private versions;
    private uploaded;
    private mappingUrl;
    private forgetMapping;
    constructor(cache: Cache, user: string, book: Book, device: SystemContacts);
    private card;
    preview(people: Person[], items: {
        url: string;
        etag: string;
    }[], onCompare?: () => Promise<void>): Promise<ContactDiff[]>;
    additions(): string[];
    applyAddition(id: string, tags: Map<string, string>, writer: ContactWriter): Promise<string>;
    deleteOne(id: string, fresh: Person[], skipped: number, removeCloud: (url: string, etag: string) => Promise<void>): Promise<void>;
    applyOne(id: string, direction: string, tags: Map<string, string>, writer: ContactWriter, uuid: string, choices?: string[]): Promise<void>;
}

import type { Book, Person, Report } from './model';
import type { Cache } from './cache';
export declare const GROUP_TITLE = "HarborDAV \u00B7 iCloud";
export interface Member {
    id: number;
    key: string;
    person: Person;
}
export interface DeviceGroup {
    groupId: number;
    list(): Promise<Member[]>;
    read(key: string, id: number): Promise<Member>;
    add(person: Person): Promise<Member>;
    update(member: Member, person: Person): Promise<Member>;
}
export interface ContactWriter {
    save(person: Person, uuid: string): Promise<string>;
}
export declare function syncGroup(cache: Cache, user: string, book: Book, people: Person[], device: DeviceGroup, writer: ContactWriter): Promise<Report>;

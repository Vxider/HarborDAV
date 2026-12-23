import type { Appointment, Person, Item } from './model';
export declare function parsePerson(item: Item): Person;
export declare function personData(old: Item | undefined, person: Person, uuid: string): string;
export declare function parseEvent(body: string): Appointment;
export declare function eventData(old: string, event: Appointment): string;

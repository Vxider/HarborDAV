import type { Appointment, Person, Item } from './model';
export declare function parsePerson(item: Item): Person;
export declare function confirmsCreation(actual: string, expected: string): boolean;
export declare function matchesPerson(person: Person, query: string): boolean;
export declare function personData(old: Item | undefined, person: Person, uuid: string): string;
export declare function parseEvent(body: string): Appointment;
export declare function eventData(old: string, event: Appointment): string;

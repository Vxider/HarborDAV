import type { Book, Item } from './model';
export interface CacheDB {
    execute(sql: string, args: string[]): void;
    values(sql: string, args: string[]): string[];
    atomic(work: () => void): void;
}
export declare class Cache {
    private db;
    constructor(db: CacheDB);
    private read;
    private write;
    get(id: string): string | undefined;
    memberRecords(): Map<string, string>;
    set(id: string, raw: string): void;
    drop(id: string): void;
    private scope;
    load(user: string, book: Book): Item[];
    replace(user: string, book: Book, old: Item[], items: Item[]): void;
    clearContacts(): void;
}

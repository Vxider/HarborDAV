import type { Book, Item, Transport } from './model';
export declare class Dav {
    private wire;
    constructor(wire: Transport);
    private request;
    private props;
    discover(contacts: boolean, china: boolean): Promise<Book[]>;
    index(book: Book): Promise<Map<string, string>>;
    fetch(book: Book, urls: string[]): Promise<Item[]>;
    gone(book: Book, url: string): Promise<boolean>;
    write(book: Book, url: string, etag: string, body: string): Promise<string>;
}

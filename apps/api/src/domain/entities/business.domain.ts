export interface BusinessData {
    readonly id: number;
    readonly url: string;
    readonly name: string;
    readonly address: string;
    readonly city: string;
    readonly department: string;
    readonly added_on: number;
}

export class Business {
    readonly id: number;
    readonly url: string;
    readonly name: string;
    readonly address: string;
    readonly city: string;
    readonly department: string;
    readonly added_on: number;

    constructor(data: BusinessData) {
        this.id = data.id;
        this.url = data.url;
        this.name = data.name;
        this.address = data.address;
        this.city = data.city;
        this.department = data.department;
        this.added_on = data.added_on;
    }
}

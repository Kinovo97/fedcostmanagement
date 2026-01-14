/*
 idb.js - Cost Manager Database Wrapper
*/
const idb = {
    db: null,
    exchangeRates: null,

    setExchangeRates: function (rates) {
        this.exchangeRates = rates;
    },


    openCostsDB: function (dbName, version) {
        return new Promise((resolve, reject) => {
            if (!window.indexedDB) {
                reject("IndexedDB not supported");
                return;
            }
            const request = window.indexedDB.open(dbName, version);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains("costs")) {
                    db.createObjectStore("costs", { keyPath: "id", autoIncrement: true });
                }
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                resolve(this);
            };

            request.onerror = (event) => {
                reject(`Error opening DB: ${event.target.error}`);
            };
        });
    },

    addCost: function (cost) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject("Database is not open");
                return;
            }
            const transaction = this.db.transaction(["costs"], "readwrite");
            const store = transaction.objectStore("costs");

            const costItem = {
                sum: parseFloat(cost.sum),
                currency: cost.currency,
                category: cost.category,
                description: cost.description,
                date: {
                    day: new Date().getDate(),
                    month: new Date().getMonth() + 1,
                    year: new Date().getFullYear()
                }
            };

            const request = store.add(costItem);

            request.onsuccess = () => {
                resolve(costItem);
            };

            request.onerror = (event) => {
                reject(`Error adding cost: ${event.target.error}`);
            };
        });
    },

    deleteCost: function (id) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject("Database is not open");
                return;
            }
            const transaction = this.db.transaction(["costs"], "readwrite");
            const store = transaction.objectStore("costs");
            const request = store.delete(id);

            request.onsuccess = () => {
                resolve(true);
            };

            request.onerror = (event) => {
                reject(`Error deleting cost: ${event.target.error}`);
            };
        });
    },

    getReport: function (year, month, currency) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject("Database is not open");
                return;
            }

            if (!this.exchangeRates) {
                reject("Exchange rates are not set");
                return;
            }

            const targetCurrency = currency || "USD";

            const convert = (amount, from, to) => {
                const a = Number(amount);
                if (!Number.isFinite(a)) return 0;
                if (!this.exchangeRates[from] || !this.exchangeRates[to]) return 0;

                // Meaning: 1 USD = exchangeRates[currency]
                const usd = a / this.exchangeRates[from];
                return usd * this.exchangeRates[to];
            };

            const transaction = this.db.transaction(["costs"], "readonly");
            const store = transaction.objectStore("costs");
            const request = store.openCursor();

            const costs = [];
            let total = 0;

            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    const item = cursor.value;
                    const id = cursor.key;

                    const itemYear = Number(item.date?.year);
                    const itemMonth = Number(item.date?.month);

                    if (itemYear === Number(year)) {
                        if (Number(month) === 0 || itemMonth === Number(month)) {
                            const convertedSum = convert(item.sum, item.currency, targetCurrency);

                            const reportItem = {
                                id: id,
                                sum: Number(convertedSum),
                                currency: targetCurrency,
                                category: item.category,
                                description: item.description,
                                date: item.date
                            };

                            costs.push(reportItem);
                            total += Number(convertedSum);
                        }
                    }

                    cursor.continue();
                } else {
                    resolve({
                        year: Number(year),
                        month: Number(month),
                        costs: costs,
                        total: {
                            currency: targetCurrency,
                            total: Number(total)
                        }
                    });
                }
            };

            request.onerror = (event) => {
                reject(`Error fetching report: ${event.target.error}`);
            };
        });
    }
};

export default idb;
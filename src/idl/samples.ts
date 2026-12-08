export interface IdlSample {
  id: string
  title: string
  note: string
  src: string
}

export const IDL_SAMPLES: IdlSample[] = [
  {
    id: 'stock',
    title: 'سرویس انبار',
    note: 'فروش از انبار موجودی می‌پرسد؛ همان مثال جلسه',
    src: `module Inventory {
  enum Warehouse { TEHRAN, ISFAHAN, SHIRAZ };

  struct StockInfo {
    string sku;
    long qty;
    Warehouse site;
    double price;
  };

  exception OutOfStock {
    string sku;
    long requested;
    long available;
  };

  interface Stock {
    long getStock(in string sku);
    boolean reserve(in string sku, in long qty) raises (OutOfStock);
    StockInfo describe(in string sku);
    void audit(in string sku, out long counted, out boolean ok);
    oneway void notifyLowStock(in string sku);
  };
};
`,
  },
  {
    id: 'airline',
    title: 'رزرو بلیت هواپیما',
    note: 'struct تو در تو، sequence و enum؛ مثال مسافر VIP',
    src: `module Airline {
  enum SeatClass { ECONOMY, BUSINESS, FIRST };

  struct Passenger {
    string name;
    short age;
    boolean vip;
  };

  struct Segment {
    string flight;
    string origin;
    string destination;
    SeatClass cls;
  };

  typedef sequence<Passenger> PassengerList;

  struct Booking {
    long id;
    PassengerList passengers;
    sequence<Segment> segments;
    double total;
  };

  exception SoldOut {
    string flight;
  };

  interface Reservation {
    Booking book(in PassengerList passengers, in sequence<Segment> segments) raises (SoldOut);
    boolean cancel(in long id);
    sequence<Booking> listByPassenger(in string name);
  };
};
`,
  },
  {
    id: 'atm',
    title: 'خودپرداز بانکی',
    note: 'استثناها، attribute و long long؛ مثال ATM جلسه',
    src: `module Bank {
  typedef long long Rial;
  enum TxKind { DEPOSIT, WITHDRAW, TRANSFER };

  struct Receipt {
    long long txId;
    Rial balance;
    TxKind kind;
    string terminal;
  };

  exception InsufficientFunds {
    Rial balance;
    Rial requested;
  };

  exception CardBlocked {
    string reason;
  };

  interface Atm {
    attribute string terminalId;
    readonly attribute long cashLeft;
    Receipt withdraw(in string pan, in string pin, in Rial amount) raises (InsufficientFunds, CardBlocked);
    Rial balance(in string pan, in string pin) raises (CardBlocked);
    void swallowCard(in string pan, out string reason);
  };
};
`,
  },
]

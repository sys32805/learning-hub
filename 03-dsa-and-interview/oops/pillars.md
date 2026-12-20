# Four pillars of OOPs

**Level:** TCS → Product  
**Examples you can run:** [1. Encapsulation](03-dsa-and-interview/oops/examples.md?id=_1-encapsulation-a-wallet-that-protects-its-balance), [2. Abstraction](03-dsa-and-interview/oops/examples.md?id=_2-abstraction-checkout-that-does-not-know-the-vendor), [3. Inheritance](03-dsa-and-interview/oops/examples.md?id=_3-inheritance-savings-and-current-accounts), [4. Runtime polymorphism](03-dsa-and-interview/oops/examples.md?id=_4-runtime-polymorphism-one-loop-many-notification-types), with real output.  
**Also see:** [Advanced guide](03-dsa-and-interview/oops/04-advanced-oops-interview.md)

---

## 1. Encapsulation

**Meaning:** Bundle data + methods; hide state; expose controlled behavior.

```java
class BankAccount {
  private double balance; // hidden
  public void deposit(double amt) {
    if (amt > 0) balance += amt;
  }
  public double getBalance() { return balance; }
}
```

**Practical example (ATM withdrawal):** An ATM must never let the balance go below zero, and must never dispense more than ₹10,000 per transaction. Both rules sit inside the account, so every channel (ATM, app, branch) gets them for free.

```java
class SavingsAccount {
  private long balance;                                   // nobody outside can set it
  private static final long ATM_LIMIT = 10_000;

  void deposit(long amount) {
    if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
    balance += amount;
  }
  void withdrawAtAtm(long amount) {
    if (amount > ATM_LIMIT) throw new IllegalArgumentException("ATM limit is " + ATM_LIMIT);
    if (amount > balance)   throw new IllegalStateException("insufficient balance");
    balance -= amount;
  }
  long balance() { return balance; }
}

SavingsAccount acc = new SavingsAccount();
acc.deposit(15_000);
acc.withdrawAtAtm(12_000);   // IllegalArgumentException: ATM limit is 10000
acc.withdrawAtAtm(4_000);    // ok, balance() is now 11000
// acc.balance = 1_000_000;  // does not compile: balance has private access
```

**Result:** the rules cannot be skipped, because the only way to change `balance` is through the methods that check them.

### Trick Q

**Q:** Is making fields `public` still encapsulation?  
**A:** Weak encapsulation. Encapsulation exists (class boundary) but **data hiding** is broken. Interviewers want both.

**Q:** Encapsulation vs Abstraction?  
**A:** Encapsulation = protect data. Abstraction = hide complexity / show essentials.

**Practical example:** In a food app, `Wallet` keeps `balance` private so only `debit()` can reduce it: that is **encapsulation** (protecting the data and its rule). `OrderService` calls `paymentGateway.charge()` without knowing whether Razorpay or PayU is behind it: that is **abstraction** (hiding how it is done). One protects state inside a class; the other hides the implementation behind a contract.

---

## 2. Abstraction

**Meaning:** Show *what*, hide *how* (`interface` / `abstract class`).

```java
interface Payment { boolean pay(double amount); }
class UpiPayment implements Payment {
  public boolean pay(double amount) { /* UPI details hidden */ return true; }
}
```

**Practical example (sending OTP):** The login screen needs "send this OTP to this user". It should not care whether the OTP goes by SMS through Twilio or MSG91, or by email.

```java
interface OtpSender { void send(String phone, String otp); }

class Msg91Sender implements OtpSender {
  public void send(String phone, String otp) {
    // HTTP call, API key, retry rules, DLT template id ... all hidden here
    System.out.println("MSG91 -> " + phone + ": " + otp);
  }
}

class LoginService {
  private final OtpSender sender;
  LoginService(OtpSender sender) { this.sender = sender; }
  void requestOtp(String phone) { sender.send(phone, "4821"); }   // only WHAT, not HOW
}

new LoginService(new Msg91Sender()).requestOtp("98xxxxxx10");   // MSG91 -> 98xxxxxx10: 4821
```

**Result:** if the company moves from MSG91 to Twilio, only a new `TwilioSender` class is written. `LoginService` and its tests do not change.

### Trick Q

**Q:** Can abstraction exist without encapsulation?  
**A:** Yes theoretically (public fields behind an interface), but good design uses both.

---

## 3. Inheritance

**Meaning:** IS-A reuse via `extends` (one class) / `implements` (many interfaces).

```java
class Animal { void eat() {} }
class Dog extends Animal { void bark() {} }
```

**Practical example (employees and payroll):** Every employee has an id, a name and a salary slip. A manager also gets a team bonus. A manager *is an* employee, so inheritance fits.

```java
class Employee {
  protected final String name;
  protected final long basePay;
  Employee(String name, long basePay) { this.name = name; this.basePay = basePay; }
  long monthlyPay() { return basePay; }
  String slip() { return name + " pay=" + monthlyPay(); }        // written once, reused
}

class Manager extends Employee {
  private final int teamSize;
  Manager(String name, long basePay, int teamSize) { super(name, basePay); this.teamSize = teamSize; }
  @Override long monthlyPay() { return basePay + teamSize * 2_000; }   // only the difference
}

new Employee("Ravi", 50_000).slip();     // Ravi pay=50000
new Manager("Asha", 80_000, 5).slip();   // Asha pay=90000
```

**Result:** `slip()` is written once in `Employee` and works for managers too, because it calls the overridden `monthlyPay()`.

### Trick Q

**Q:** Why no multiple class inheritance in Java?  
**A:** Avoid **diamond problem** ambiguity. Multiple interfaces are allowed.

**Practical example:** If `class SmartPhone extends Camera, Phone` were allowed and both parents had a `battery` field and a `powerOn()` method, which battery and which `powerOn` would a smartphone have? Java avoids the question: `class SmartPhone extends Device implements Camera, Phone`, where only `Device` holds state.

**Q:** Is inheritance always good for reuse?  
**A:** No — prefer **composition** when not a true IS-A (product companies love this).

**Practical example:** `class Car extends Engine` to "reuse" `start()` is wrong: a car is not an engine, and the car would expose `engine.rebore()` and every other engine method. `class Car { private final Engine engine; }` is right: a car *has an* engine, and you can fit an electric engine later.

---

## 4. Polymorphism

**Meaning:** One interface, many behaviors.

- **Compile-time:** overloading  
- **Runtime:** overriding (dynamic dispatch)

```java
Animal a = new Dog();
a.eat(); // Dog version if overridden
```

**Practical example (discounts at checkout):** The checkout applies "the current offer". Today it is a festival offer, tomorrow a first-order offer.

```java
interface Offer { long apply(long amount); }
class FestivalOffer   implements Offer { public long apply(long a) { return a * 90 / 100; } }   // 10 % off
class FirstOrderOffer implements Offer { public long apply(long a) { return Math.max(a - 100, 0); } } // ₹100 off
class NoOffer         implements Offer { public long apply(long a) { return a; } }

long checkout(long amount, Offer offer) { return offer.apply(amount); }   // one line, any offer

checkout(1000, new FestivalOffer());     // 900
checkout(1000, new FirstOrderOffer());   // 900
checkout(1000, new NoOffer());           // 1000
```

**Overloading in the same scenario:** `long checkout(long amount)` and `long checkout(long amount, Offer offer)` are two overloads. The compiler picks one from the arguments you pass.

**Result:** `checkout` never has `if (offerType == ...)`. A new offer is a new class.

### Trick Q

**Q:** Can we override `static` methods?  
**A:** No — they are **hidden**, not overridden. Call depends on **reference type**.

**Practical example:** `class Tax { static double rate() { return 0.18; } }` and `class FoodTax extends Tax { static double rate() { return 0.05; } }`. With `Tax t = new FoodTax();`, `t.rate()` returns `0.18`, not `0.05`, and a food bill is overtaxed. Make `rate()` an instance method if it must vary by object.

**Q:** Can constructors be inherited?  
**A:** No. Subclass calls `super(...)` explicitly or implicitly.

**Practical example:** `Employee(String name, long basePay)` is not available as `new Manager("Asha", 80_000)`. `Manager` must declare its own constructor and call `super(name, basePay)`, because a manager also needs a `teamSize` that the parent constructor knows nothing about.

---

## Must-say in interview (30 sec)

> Encapsulation protects state, abstraction simplifies API, inheritance models IS-A carefully, polymorphism enables extensibility without changing callers — that’s Open/Closed in practice.

**Say it with one scenario:** "In a payment app, the wallet keeps its balance private (encapsulation), checkout talks to a `PaymentGateway` interface (abstraction), `UpiPayment` and `CardPayment` share a `Payment` base (inheritance), and checkout calls `payment.pay()` without knowing which one it has (polymorphism)."

Next: [Class / Object / Constructor](03-dsa-and-interview/oops/class-object-constructor.md)

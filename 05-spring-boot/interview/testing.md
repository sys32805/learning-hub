# Testing Spring Boot applications

**Level:** SDE-2 / SDE-3
**Home:** [Spring interview](05-spring-boot/interview/README.md)

Senior interviews expect you to describe a **test strategy**, not just write `assertEquals`.

## 1. Test pyramid
| Level | Speed | Tools | What it proves |
|-------|-------|-------|----------------|
| Unit | ms | JUnit 5, Mockito, AssertJ | Logic of one class |
| Slice | seconds | `@WebMvcTest`, `@DataJpaTest` | One layer with Spring wiring |
| Integration | seconds+ | `@SpringBootTest`, Testcontainers | Real DB / broker, whole flow |
| Contract | seconds | Spring Cloud Contract, Pact | Service A and B agree on the API |
| End to end | slow | Selenium, REST Assured on a deployed env | Critical user journeys only |

Many fast unit tests, fewer integration tests, very few end-to-end tests.

## 2. Unit test with Mockito (no Spring)
```java
@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock PaymentClient paymentClient;
    @Mock OrderRepository repo;
    @InjectMocks OrderService service;

    @Test
    void placeOrder_savesOrder_whenPaymentSucceeds() {
        when(paymentClient.charge(any())).thenReturn(PaymentResult.ok("tx1"));
        when(repo.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        Order o = service.place(new OrderRequest("u1", BigDecimal.TEN));

        assertThat(o.getStatus()).isEqualTo(OrderStatus.PAID);
        verify(repo).save(argThat(x -> x.getPaymentRef().equals("tx1")));
    }

    @Test
    void placeOrder_throws_whenPaymentFails() {
        when(paymentClient.charge(any())).thenThrow(new PaymentException("declined"));

        assertThatThrownBy(() -> service.place(new OrderRequest("u1", BigDecimal.TEN)))
            .isInstanceOf(PaymentException.class);
        verifyNoInteractions(repo);
    }
}
```
- `@Mock` creates a fake, `@Spy` wraps a real object, `@InjectMocks` builds the class under test.
- Mock collaborators at the boundary. Don't mock value objects or the class under test.
- `ArgumentCaptor` to inspect what was passed. `verify(mock, times(1))`, `never()`, `inOrder`.
- Too many mocks or `verify` on everything makes tests brittle. Assert on **outcomes** first.
- Test names: `method_expectedBehaviour_whenCondition`. One behaviour per test. Arrange, Act, Assert.

## 3. Web layer slice
```java
@WebMvcTest(OrderController.class)
class OrderControllerTest {

    @Autowired MockMvc mvc;
    @MockitoBean OrderService service;     // Spring Boot 3.4+. Older: @MockBean

    @Test
    void createOrder_returns201() throws Exception {
        when(service.place(any())).thenReturn(new OrderDto(1L, "PAID"));

        mvc.perform(post("/api/orders")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"userId":"u1","amount":10}
                """))
           .andExpect(status().isCreated())
           .andExpect(jsonPath("$.status").value("PAID"));
    }

    @Test
    void createOrder_returns400_onInvalidBody() throws Exception {
        mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content("{}"))
           .andExpect(status().isBadRequest());
    }
}
```
Loads only controllers, advice, converters, filters. No services or DB. With Spring Security add `@WithMockUser` and `.with(csrf())`.

## 4. Repository slice with a real database
`@DataJpaTest` uses an embedded H2 by default. **H2 differs from MySQL/PostgreSQL** (SQL dialect, locking, JSON types), so prefer Testcontainers.
```java
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers
class OrderRepositoryTest {

    @Container
    @ServiceConnection                                   // Spring Boot 3.1+: wires the datasource automatically
    static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16");

    @Autowired OrderRepository repo;

    @Test
    void findsOrdersByUser() {
        repo.save(new Order("u1", BigDecimal.TEN));
        assertThat(repo.findByUserId("u1")).hasSize(1);
    }
}
```
Each `@DataJpaTest` method runs in a transaction that rolls back.

## 5. Full integration test
```java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class OrderFlowIT {
    @Container @ServiceConnection static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16");
    @Container @ServiceConnection static KafkaContainer kafka =
        new KafkaContainer(DockerImageName.parse("confluentinc/cp-kafka:7.6.0"));

    @Autowired TestRestTemplate rest;

    @Test
    void placesOrderEndToEnd() {
        ResponseEntity<OrderDto> r = rest.postForEntity("/api/orders", new OrderRequest("u1", BigDecimal.TEN), OrderDto.class);
        assertThat(r.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }
}
```
- Share containers across tests (static, singleton) to keep the build quick.
- Mock external HTTP services with WireMock or MockWebServer.
- For async results use `Awaitility.await().atMost(5, SECONDS).untilAsserted(...)` and never `Thread.sleep`.

## 6. Good practices
- Deterministic: inject `Clock`, no real network, no shared mutable static state, no ordering between tests.
- Test data builders or object mothers instead of long constructors.
- Coverage is a signal, not a goal. Check branches, error paths and boundaries (null, empty, max).
- Tests run in CI on every PR. Flaky tests get fixed or quarantined quickly.
- Test **behaviour**, not implementation. Refactoring should not break tests.
- Avoid `@SpringBootTest` for everything. It is slow because it starts the whole context.

## 7. Interview answers
**Q: How do you test a class that calls a payment API?**
Unit test with a mocked client for logic. Integration test against WireMock for serialization, timeouts and error mapping. A contract test to catch API drift.

**Q: `@Mock` vs `@MockBean`/`@MockitoBean`?**
`@Mock` is plain Mockito. `@MockitoBean` (previously `@MockBean`) replaces a bean in the Spring context. Each distinct set of mock beans creates a new context and slows the suite.

**Q: Why Testcontainers over H2?**
Same engine as production, so dialect, constraint, locking and migration behaviour match.

**Q: How do you test transactional behaviour?**
A `@SpringBootTest` that triggers a failure and asserts the DB state afterwards. Don't put `@Transactional` on the test, because the test transaction hides the commit and rollback you want to check.

**Q: How do you test concurrency?**
`ExecutorService` plus `CountDownLatch` to start threads together, assert the invariant after, repeat many times. Verify with DB constraints as well.

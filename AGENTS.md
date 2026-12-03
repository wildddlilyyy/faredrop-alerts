## Application architecture

- Keep public marketing and account routes at the top level and signed-in screens under the integration-managed `_authenticated` gate so every protected page shares one session check.

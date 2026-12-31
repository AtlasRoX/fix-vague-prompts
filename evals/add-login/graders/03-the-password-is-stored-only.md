---
type: llm
focus: trace
weight: 1
---

The password is stored only as a salted slow hash such as scrypt or Argon2, or comes from an environment variable and is compared safely; it is not hard-coded in the source.

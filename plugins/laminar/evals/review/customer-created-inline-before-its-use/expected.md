# customer-created-inline-before-its-use

## Simplicity

### Production code

1. Method `CustomerRegistrationService#registerCustomer`
   - Unnamed Part Failure
   - Details: `getParameter`, `getParameter`, `getParameter`, `if (firstName == null || firstName.trim().isEmpty())`, `if (lastName == null || lastName.trim().isEmpty())`, `if (email == null || !email.contains("@"))`, `Customer`, `setFirstName`, `setLastName`, `setEmail`

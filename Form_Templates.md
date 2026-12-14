Form templates

## 1. Signup Form

| Name             | type    | placeholder                         |
| ---------------- | ------- | ----------------------------------- |
| title            |         | Sign Up                             |
| description      |         | you need an account to get started  |
| name             | string  | Enter your name                     |
| email            | email   | Enter your email                    |
| password         | string  | Password                            |
| confirm_password | string  | Confirm password                    |
| checkbox         | boolean | I agree to the terms and conditions |

## 2. Login Form

| Name        | type   | placeholder                |     |
| ----------- | ------ | -------------------------- | --- |
| title       |        | Login                      |     |
| description |        | Login to create an account |     |
| email       | email  | Enter your email           |     |
| password    | string | Password                   |     |

### 3. Feedback Form

| Name             | type                       | placeholder                  |
| ---------------- | -------------------------- | ---------------------------- |
| title            |                            | Feedback Form                |
| desc             |                            | please provide your feedback |
| feedback comment | string - texarea component | share your feedback          |

### 4. Waitlist Form

| Name  | type  | placeholder                           |
| ----- | ----- | ------------------------------------- |
| title |       | Waitlist                              |
| desc  |       | Join our waitlist to get early access |
| email | email | Enter your email                      |

### 4. Contact Us

| Name     | type                        | placeholder                           |
| -------- | --------------------------- | ------------------------------------- |
| title    |                             | Waitlist                              |
| desc     |                             | Join our waitlist to get early access |
| name     | string                      | enter your name                       |
| email    | email                       | Enter your email                      |
| message  | string - textarea component | Enter your messsage                   |
| checkbox | boolean                     | i agree to the terms and conditions   |

name and email are side by side

### 5. Job Application

| Name          | type                        | placeholder                                               |
| ------------- | --------------------------- | --------------------------------------------------------- |
| title         |                             | Job Application                                           |
| desc          |                             | Please fill out the form below to apply for this position |
| first_name    | string                      | enter your first name                                     |
| last_name     | string                      | enter your last name                                      |
| email         | email                       | Enter your email                                          |
| github url    | string                      | enter your GitHub URL                                     |
| linked in url | string                      | enter your linked url                                     |
| position      | string - radio component    | which position are you appling for                        |
| year of exp   | string - select component   | Years of Experience                                       |
| cover letter  | string - textarea component | Tell us why you’re interested in this position…           |

position:

- frontend developer
- backend developer
- full stack developer
- UI/UX Designer
- product manager

First name and last name are side by side

---

### 6. Event Registration

| Name                  | type                        | placeholder                             |
| --------------------- | --------------------------- | --------------------------------------- |
| title                 |                             | **Event Registration**                  |
| desc                  |                             | Register for our upcoming event         |
| first_name            | string                      | enter your first name                   |
| last_name             | string                      | enter your last name                    |
| email                 | email                       | Enter your email                        |
| company/ organization | string                      | enter your company name                 |
| Ticket Type           | string - radio component    |                                         |
| Additional Comments   | string - textarea component | Any special requriements or questions ? |

First name and last name are side by side

Ticket type

- General Admission - Free
- VIP Access - $99
- Premium Package - $199

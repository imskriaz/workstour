# Website and admin polish, request 304

Checked on 26 December 2026 in Chrome 159 with mouse and emulated touch.

## Company website

| Before | Now |
| --- | --- |
| Below 820 px the section links were hidden | They have their own line, which stays while scrolling |
| At 320 px a button covered the name | Every part stands clear from 320 to 1440 px |
| Open the app appeared late and moved the button beside it | Its place is held while the page checks the app |
| The focus ring had 1.7:1 contrast on paper | 11.4:1 on paper and 6.7:1 on teal |
| An unknown address gave bare text | It has [a page of its own](../../website/404.html) with a way home |

`website` checks four sizes from 800 to 1440 px and `website-touch` six from 320 to 844 px. Both open the missing page. The visible caption says that every picture was taken in the app.

## Admin panel

| Before | Now |
| --- | --- |
| A search or a refresh wiped unsaved prices | They are kept, counted and can be undone |
| Enter pressed twice could decide a payment | The dialog starts on Cancel and says a verdict cannot be changed |
| A double press sent a request twice | One press makes one change |
| Verify and Reject were cut off at 1440 px and missing at 1024 px | Always in view |
| A phone scrolled tables sideways | Each record is a labelled card |
| Raw floor numbers, campus addresses and setting names | Floor codes, campus names and the words on the form |

A coupon was refused on its own last day, because the day was read as its first moment in UTC. It now holds to midnight in Bangladesh, by [one rule](../../shared/coupons.js) that the price, the panel and [its test](../../tests/coupons.test.js) share.

`admin` checks every section at 1440, 1024, 390 and 320 px, with data, loading, empty and failed, and six dialogs.

## Open

- A physical phone, Safari, Firefox, 200% text zoom and a screen reader are not checked.
- Each save of prices writes every setting to the activity log, so the log does not show which one changed.
- At 1024 px a long row can pass under its buttons. The table scrolls.

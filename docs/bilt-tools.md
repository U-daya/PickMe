# Bilt Member MCP tools

Fetched 2026-12-12T01:37:43.692Z. 71 tools.

## freeze_bilt_card

Lock (freeze) a Bilt Card to stop new transactions — the member's own card, or for a primary cardholder an authorized user's card. This server has no confirm step: the call locks the card at once. Before calling, name the card to the member by product and last 4 (never the card UUID) and wait for their explicit yes in the conversation; never call in the same turn as the request. Take card_id from get_bilt_cards for the member's own card, or accounts[].authorizedUsers[].cards[].cardId from get_authorized_users for an authorized user's card. The member can unlock it any time.

```json
{
  "type": "object",
  "properties": {
    "card_id": {
      "type": "string"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "card_id"
  ],
  "additionalProperties": false
}
```

## unfreeze_bilt_card

Unlock (unfreeze) a Bilt Card the member locked — their own card, or for a primary cardholder an authorized user's card. This server has no confirm step: the call unlocks the card at once. Before calling, name the card to the member by product and last 4 (never the card UUID) and wait for their explicit yes in the conversation; never call in the same turn as the request. Take card_id as for freeze_bilt_card. A never-activated card is not locked; it needs activation in the Bilt app. An account-level hold cannot be lifted here: the result says so.

```json
{
  "type": "object",
  "properties": {
    "card_id": {
      "type": "string"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "card_id"
  ],
  "additionalProperties": false
}
```

## get_authorized_users

<summary>Lists authorized users, their cards and spend limits, and rewards recipients to determine whose Elite Status / Fast-Track their purchases build.</summary>

<when_to_use>
- User asks whether they have authorized users or who they are
- User asks to lock, unlock, or replace an authorized user's card — call this first to get that AU's card id; get_wallet only lists the caller's own cards
- User asks about an authorized user's spending limit (monthly or per-transaction)
- User asks who earns points or Bilt Cash on an authorized user's housing/rent spend
- User asks why points did or didn't post when an authorized user paid rent
- User asks whether an authorized user's spend or points count toward the primary cardholder's or AU's own Elite Status / Fast-Track, or wants AU purchases added to their status progress
</when_to_use>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_balance_transfer_summary

<summary>Checks whether the user has an active balance transfer offer on their Bilt Card and returns the offer details.</summary>

<when_to_use>
- The user asks whether they can do a balance transfer to their Bilt Card, whether they have a balance transfer offer, or how to start a balance transfer
- The user asks about their balance transfer offer terms (promo APR, fee, duration, maximum amount)
</when_to_use>

<when_not_to_use>
- NOT for general balance transfer program rules (processing timing, cancellation, rewards exclusions, effect on credit) — use lookup_bilt_knowledge with categories=["bilt_card_management"]
- NOT for outbound transfers (moving a Bilt Card balance TO another card) — those are initiated through the other card's issuer
</when_not_to_use>

<important>
- Omit card_id for the member's own card. Pass it only for a specific card: an
  authorized user's card from get_authorized_users, or the biltCardUuid of the
  card the member picked when they have several (never the numeric wallet id).
</important>

<args>
- card_id: biltCardUuid of a specific card; omit for the member's own card.
</args>

```json
{
  "type": "object",
  "properties": {
    "card_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_bilt_card_account_summary

<summary>Retrieves account summary for a specific Bilt Card 2.0.</summary>

<when_to_use>
- Card account summary questions like balance, credit limit, available credit, due date
- Card account anniversary, when updated card rewards start, or the deadline to opt out and keep 4% Flexible Bilt Cash
- The member's APR, interest rate, introductory or promotional APR, or the 10% APR on their card
</when_to_use>

<important>
- Omit card_id for the member's own card. Pass it only for a specific card: an authorized user's card from get_authorized_users, or the biltCardUuid of the card the member picked when they have several (never the numeric wallet id).
- Don't offer to pay the card balance; the member pays their Bilt Card in the Bilt app.
- Don't offer to set up or change card autopay; the member does this in the Bilt app.
- Don't offer to change the credit limit or replace a card; the member does this in the Bilt app.
</important>

<args>
- card_id: biltCardUuid of a specific card; omit for the member's own card.
</args>

```json
{
  "type": "object",
  "properties": {
    "card_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_bilt_card_application

<summary>Retrieves the latest Bilt Card 2.0 application status.</summary>

<when_to_use>
- Application status questions (e.g., "Is my card application approved?")
</when_to_use>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_bilt_card_delivery_tracking

<summary>Retrieves delivery tracking information for a physical Bilt Card 2.0.</summary>

<when_to_use>
- User asks where their card is or when it will arrive
- User says they haven't received their card yet
- User wants tracking details for their card shipment
- User asks about delivery status of their Bilt Card
</when_to_use>

<important>
- Omit card_id for the member's own card. Pass it only for a specific card: an
  authorized user's card from get_authorized_users, or the biltCardUuid of the
  card the member picked when they have several (never the numeric wallet id).
- This also works for replacement cards. When a card is replaced (lost, stolen,
  damaged), the old card is closed and a new card is created. Retrieving the
  user's wallet/cards returns the current active card, so using that card's
  biltCardUuid here will return tracking for the latest shipment, including
  replacement shipments.
- After a product change (upgrade or downgrade between Bilt Blue, Obsidian and
  Palladium) the card keeps the same biltCardUuid, and the tracking on it may
  still be the previous product's card until the new card ships. This tool
  detects that case and labels the tracking accordingly.
</important>

<args>
- card_id: biltCardUuid of a specific card; omit for the member's own card.
</args>

```json
{
  "type": "object",
  "properties": {
    "card_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_bilt_card_dispute_initiation

<summary>Checks how a Bilt Card 2.0 transaction dispute should be handled.</summary>

<when_to_use>
- Call this tool when the user wants to dispute a transaction on their Bilt Card.
  The backend determines the correct dispute flow based on the transaction
  (e.g. Bilt merchant or housing transactions are escalated to support,
  other transactions go to the dispute webview).
</when_to_use>

<when_not_to_use>
- The row is listed under pending in get_bilt_card_transactions (not posted yet,
  whatever its disputable value): say it can be disputed once it shows as posted.
- The row's disputable is ineligible (offer a specialist) or in_progress (they can
  track the open dispute on that transaction in the app).
- Only rows with disputable=eligible, or settled rows with no disputable value,
  reach this tool.
</when_not_to_use>

<important>
- Omit card_id for the member's own card. Pass it only for a specific card: an
  authorized user's card from get_authorized_users, or the biltCardUuid of the
  card the member picked when they have several (never the numeric wallet id).
- Requires transaction_id from the transaction the user wants to dispute. If the user
  does not specify a transaction, first call get_bilt_card_transactions to help them
  identify the correct transaction.
</important>

<args>
- card_id: biltCardUuid of a specific card; omit for the member's own card.
- transaction_id: The transactionId from get_bilt_card_transactions to dispute
  (the top-level transactionId field, NOT any auth/authLifecycleUuid value)
</args>

```json
{
  "type": "object",
  "properties": {
    "card_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "transaction_id": {
      "type": "string"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "transaction_id"
  ],
  "additionalProperties": false
}
```

## get_bilt_card_scheduled_payments

<summary>Retrieves scheduled payments and autopay configuration for a specific Bilt Card 2.0.</summary>

<when_to_use>
- Scheduled/pending payments questions for a specific Bilt Card 2.0
- User asks whether autopay is set up on their Bilt Card
- User wants to check their Bilt Card autopay settings or status
</when_to_use>

<important>
- Omit card_id for the member's own card. Pass it only for a specific card: an
  authorized user's card from get_authorized_users, or the biltCardUuid of the
  card the member picked when they have several (never the numeric wallet id).
</important>

<args>
- card_id: biltCardUuid of a specific card; omit for the member's own card.
</args>

```json
{
  "type": "object",
  "properties": {
    "card_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_bilt_card_spend_summary

<summary>Returns a Bilt Card 2.0 housing/non-housing spend summary. With no filters it includes the open statement and most recent closed statement for rent-reward context.</summary>

<use_for>
- Housing/everyday card-spend breakdowns, how spend affects rent points, rent-reward multipliers, past statements.
- Use get_bilt_card_statement instead when the user wants a statement document/PDF.
</use_for>

<workflow>
- Omit card_id for the member's own card. Pass it only for a specific card: an
  authorized user's card from get_authorized_users, or the biltCardUuid of the
  card the member picked when they have several (never the numeric wallet id).
- This is relevant only when rewardsEarnOption is Housing-only rewards or updated card rewards; otherwise explain that it does not apply to the current configuration.
- No filters returns currentStatement plus lastClosedStatement. For a past period, pass both YYYY-MM-DD dates. statement_id directly fetches one statement. If a date search returns multiple matches, present them, ask the user to choose, then call again with its statement_id.
- lastClosedStatement supplies finalized housing spend and achieved point_multiplier; currentStatement supplies in-progress everyday spend. Treat these fields as authoritative; do not reconstruct them from transactions or account summaries. Use only multiplier and next-tier values returned by this tool; never calculate a tier, target, ratio, or multiplier from raw spend.
- If current accountHousingSpend is $0 after a claimed housing payment, it may not have posted. State the discrepancy and tool values, then point to Wallet or offer a specialist; do not infer from non-housing spend alone.
- For a broken in-app tracker, acknowledge it, provide returned values, and offer a specialist. Do not recreate tracker calculations.
- For a current/live multiplier, point to the Bilt Card screen in Wallet. A closed statement's point_multiplier may be reported as that cycle's achieved value.
</workflow>

<args>
- card_id: biltCardUuid of a specific card; omit for the member's own card.
- start_date/end_date: Optional paired YYYY-MM-DD range for past statements; omit for the current period.
- statement_id: Optional direct statement identifier, typically selected from matchingStatements.
</args>

```json
{
  "type": "object",
  "properties": {
    "card_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "start_date": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "end_date": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "statement_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_bilt_card_statement

<summary>Returns a closed Bilt Card statement and, when safe for the channel, its PDF download link.</summary>

<use_for>
- Viewing/downloading a card statement, including a named month.
- Use this instead of get_bilt_card_spend_summary when the user wants the statement document/PDF rather than a spend breakdown.
</use_for>

<workflow>
- Omit card_id for the member's own card. Pass it only for a specific card: an
  authorized user's card from get_authorized_users, or the biltCardUuid of the
  card the member picked when they have several (never the numeric wallet id).
- For a named month, pass statement_month as YYYY-MM; the tool finds it and returns the detail in one call.
- With no month, returns the two most recent closed-statement dates; present them, ask which month, then call again with it.
- Open periods are unavailable. For when a statement closed, the next close or the payment due date, use get_bilt_card_account_summary (lastStatementClosingDate, currentStatementClosingDate, paymentDueDate).
- Render downloadUrl as a clickable PDF link. Mobile may also return a statement-screen deeplink.
- Email never returns downloadUrl — it expires. Direct to Wallet > Manage Card > View Statements; never include a statement link in email.
</workflow>

<args>
- card_id: biltCardUuid of a specific card; omit for the member's own card.
- statement_month: Optional YYYY-MM month; omit to list the two most recent closed statements.
</args>

```json
{
  "type": "object",
  "properties": {
    "card_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "statement_month": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_bilt_card_transactions

<summary>Finds Bilt Card activity by date, merchant, or cardholder.</summary>

<when_to_use>
- Transactions, totals, or disputes
- Per-person spend/counts: pass cardholder_filter
</when_to_use>

<when_not_to_use>
- Rent: get_payment_history_v3; multiplier: get_bilt_card_spend_summary;
  bonus: get_signup_bonus_balance/get_point_accelerator_status
</when_not_to_use>

<important>
- Omit card_id for the member's own card; a specific card takes its
  biltCardUuid (from get_authorized_users or the member's pick), never
  the numeric wallet id.
</important>

<args>
- card_id: biltCardUuid; omit for the member's own card.
- start_date: ISO-8601 UTC; max 12 months, wider is incomplete.
- end_date: ISO-8601 UTC; needs start_date; defaults to now.
- merchant_filter: case-insensitive substring.
- cardholder_filter: case-insensitive substring.
- offset: index into matched rows; pass next_offset.
</args>

```json
{
  "type": "object",
  "properties": {
    "card_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "start_date": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "end_date": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "merchant_filter": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "cardholder_filter": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "offset": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_bilt_cards

Retrieve the member's Bilt Card 2.0 cards (Blue, Obsidian, Palladium): product, type, status, last 4, account status, opened/created/expiration dates and the member's role. cardId is an internal handle, used only as card_id for other card tools: never show it to the member, even when they ask for a card ID or number. Refer to a card by product and last 4.

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_point_accelerator_status

<summary>Returns Point Accelerator eligibility, status, activation usage, and spend progress.</summary>

<use_for>Point Accelerator status/eligibility/activation/remaining spend/yearly activations, including accelerator/"point boost" expiration or "active until" date questions.</use_for>

<workflow>
- Omit card_id for the member's own card. Pass it only for a specific card: an
  authorized user's card from get_authorized_users, or the biltCardUuid of the
  card the member picked when they have several (never the numeric wallet id).
- New activations: Obsidian or Palladium on Flexible (including opted out of updated card rewards) or updated card rewards; not Blue or Housing-only. An existing activation remains queryable as PAUSED on Housing-only and stays active on updated card rewards. Each costs $200 Bilt Cash for +1X on the next $5,000 of everyday spend; up to 5 activations per calendar year; ends at $5,000 or year-end.
- Status, as of now with no history: ACTIVE, PAUSED (Housing-only), ELIGIBLE, or INELIGIBLE with ineligibilityReason.
- Per member account, not per card: primary and authorized users activate separately, and their spend never counts toward each other's $5,000 limit.
- Direct activation to Wallet; get_bilt_cash_info is not for status/progress. Per-transaction bonus attribution: get_loyalty_activity; the applicable earning option is the one at settlement, not swipe.
</workflow>

<args>
- card_id: biltCardUuid of a specific card; omit for the member's own card.
</args>

```json
{
  "type": "object",
  "properties": {
    "card_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_signup_bonus_balance

<summary>Retrieves a Palladium cardholder's bonus spend progress and deadline: the sign-up bonus for direct applicants, or the upgrade bonus for members who upgraded into Palladium.</summary>

<when_to_use>
- When a Palladium cardholder asks about their sign-up bonus progress or spend
- When a member who upgraded to Palladium asks about their upgrade-bonus spend or deadline
- When a user wants to know how much they've spent toward their sign-up or upgrade bonus
- When a user asks when their sign-up or upgrade bonus qualifying period ends
</when_to_use>

<when_not_to_use>
- When the user does not have a Palladium card (this tool is Palladium-only)
- When the user asks about Fast-Track qualifying spend (use get_loyalty_user instead)
- When the user asks about general points balance (use get_loyalty_user instead)
</when_not_to_use>

<important>
This tool is ONLY for Palladium cardholders. If the user does not have a Palladium
card, do not call this tool.

The bonus spend tracked here is NOT the same as Fast-Track qualifying spend
from get_loyalty_user. They differ in qualifying categories, time window, and
thresholds. Never confuse or combine the two.

This tool only reports spend progress — it does NOT tell you when the 50,000-point
bonus was actually awarded. If the user asks when the bonus points posted (or to
confirm the bonus was paid out), call get_loyalty_activity and look for an entry
titled "Palladium Card Welcome Bonus" (the 50,000 points) and/or
"Palladium Card Bilt Cash Deposit" (the $300 Bilt Cash — note the $200 annual
Palladium Bilt Cash shares the same title, so distinguish by amount and date).
If the awarded date is recent, you may need to pass a start_date/end_date
covering the last few months since get_loyalty_activity defaults to the 20
most recent entries.
</important>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_referral_summary

<summary>Retrieves the user's Bilt Card 2.0 referral fulfillment summary including successful referral count and total points earned.</summary>

<when_to_use>
- User asks how many card referrals they've completed, points earned from card referrals, or whether they've hit their card referral limit
</when_to_use>

<important>
- This tool is ONLY for Bilt Card 2.0 referral summary data — not
  general promotions, dining offers, or other reward programs.
- If the user mentions legacy referral promos, milestone bonuses, or fixed
  assumptions (for example, "10,000 points for every 5 referrals"), call
  lookup_bilt_knowledge(categories=["general_information"]) first so the
  known misconception guardrails are loaded before interpreting summary data.
- Use this alongside get_referral_offers to provide complete Card 2.0
  referral program information to the user.
</important>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_bilt_cash_info

<summary>Retrieves Bilt Cash balance and eligibility information; balance_only mode also returns the member's other credit balances (Bilt-issued travel credits, rent credit, BLADE wallet).</summary>

<when_to_use>
- Default mode: any Bilt Cash question about eligibility, limits, or redemption options.
- Promo phrasing like "unlock a $X credit", "redeem my $X credit", or "use
  the $X credit in the app" (e.g. "Unlock a $25 dining credit") is a
  Bilt Cash redemption ask even when the member never says "Bilt Cash" — named
  monthly credits are Bilt Cash use cases; this tool returns their live
  eligibility. Named card-tier perk credits (e.g. the semi-annual Hotel
  Credit) are not Bilt Cash; the TRAVEL_HOTEL entry carries the
  semi-annual Hotel Credit's live state as cardholderHotelCredit.
- balance_only=True: the member asks for their dollar balance, when their
  Bilt Cash expires or how much is expiring, their rent credit balance,
  their BLADE wallet balance without a fare, or a general "what credits /
  balances do I have?" question.
</when_to_use>

<important>
- By default (balance_only=False), this tool returns eligibility for ALL Bilt Cash
  use cases at once, including POINT_ACCELERATOR. This is the right choice for
  almost every Bilt Cash question.
</important>

<args>
- balance_only: If True, returns the Bilt Cash dollar balance plus
  loyaltyCredits, rent, and blade balances. If False (default), returns
  eligibility for all Bilt Cash use cases.
- bilt_card_uuid: Optional UUID of the Bilt card to validate card product
  requirements against. If provided, card-restricted use cases will validate
  against this specific card.
</args>

```json
{
  "type": "object",
  "properties": {
    "balance_only": {
      "default": false,
      "type": "boolean"
    },
    "bilt_card_uuid": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_user_credit_score

<summary>Fetches the user's current credit score.</summary>

<when_to_use>
- When the user asks about their credit score (what is it, where to find it, check it, etc.)
- Always call this tool proactively to fetch and display the actual score, even if the user just asks where to find it
</when_to_use>

```json
{
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

## omnisearch

For fitness studios and workout classes (e.g. Barry's, SoulCycle) use categories=["FITNESS"] and put the studio/place in query. Pass the resulting merchant_catalog_id to get_classes_at_location. Search across merchants on the Bilt platform. Results carry merchant_catalog_id; use it with get_reservation_availability and make_reservation. For cuisine, area, or open-ended restaurant requests, put the member's cuisine and preferences in their own words in query, set location_name to the named city or neighborhood if any, and set categories=["DINING"].

```json
{
  "type": "object",
  "properties": {
    "query": {
      "type": "string"
    },
    "latitude": {
      "anyOf": [
        {
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "longitude": {
      "anyOf": [
        {
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "location_name": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "page_size": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "categories": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "query"
  ],
  "additionalProperties": false
}
```

## get_fitness_credit

<summary>Retrieves the member's usable fitness credits, counted and grouped by credit.</summary>

<when_to_use>
- The member asks about their fitness credits (how many, for which studio, value, expiration).
- The member wants to pay for a class with a fitness credit and book_fitness_class is available.
</when_to_use>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_fitness_classes_bookings

<summary>Retrieves user's fitness class bookings and reservations.</summary>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_past_fitness_bookings

Retrieves the user's past fitness class bookings, most recent first.

Use when the user asks about their workout history, past classes, or previous bookings.
Supports pagination via limit/offset and optional brand filtering.

<args>
- limit: Number of bookings to return per page.
- offset: Pagination offset; increment by limit to get the next page.
- brand: Brand filter (e.g. "barrys", "corepoweryoga", "rumble", "y7").
</args>

```json
{
  "type": "object",
  "properties": {
    "limit": {
      "default": 20,
      "type": "integer"
    },
    "offset": {
      "default": 0,
      "type": "integer"
    },
    "brand": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_fitness_class_details

<summary>Retrieves details for a specific fitness class, including available add-ons for Barry's classes.</summary>

<when_to_use>
- Full details on one class, including what to bring or prepare for it
  (partner-provided description and registration notes), or its
  cancellation policy before booking.
</when_to_use>

<args>
- bilt_class_id: The Bilt ID of the specific class.
</args>

Fitness classes are paid with points or a fitness credit only; card payments and Bilt Cash are not accepted here, so never offer to charge a card. Price text mentioning Bilt Cash means Bilt app checkout only, not booking here.

```json
{
  "type": "object",
  "properties": {
    "bilt_class_id": {
      "type": "string"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "bilt_class_id"
  ],
  "additionalProperties": false
}
```

## cancel_fitness_classes_booking

Cancel one of the member's fitness class bookings. The first call cancels — there is no confirm step on this server; whether the member is asked first is decided by the AI client. Take booking_id (biltBookingId) from get_fitness_classes_bookings and check its cancellation_status first: never cancel a booking marked 'Cannot be cancelled', and tell the member when no Bilt fitness credit will be issued. A credit is never a refund.

```json
{
  "type": "object",
  "properties": {
    "booking_id": {
      "type": "string"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "booking_id"
  ],
  "additionalProperties": false
}
```

## get_classes_at_location

<summary>Retrieves fitness classes at a specific studio within a time range.</summary>

<when_to_use>
Use this when the user asks about classes at a known studio/location (e.g.
"what other classes does this studio have?" or "show me evening classes at
SoulCycle Downtown"). Accepts a merchant_catalog_id from omnisearch
results (merchant id field).
</when_to_use>

<important>
- When the member names a specific time or a time boundary (e.g. "at 6",
  "around noon", "after 6pm", "before 9am"), set the window about an hour
  wider on each side of it — "at/around 6pm" → ~5pm to ~7pm, "after 6pm" →
  ~5pm through the rest of the day — so a class that starts just outside
  the asked time still comes back and can be offered as a nearby option.
- Results cover only the requested start/end window. A different time of day (e.g. "evening"
  after morning results), brand, or area needs a new call — never assume earlier results cover it.
</important>

<args>
- merchant_catalog_id: The merchant catalog ID for the studio from omnisearch results.
- start_date_time: Start date/time in the user's local timezone, ISO 8601 (e.g.,
    "2025-01-20T08:00:00"). Do NOT append "Z" — times are interpreted in the user's local
    timezone, not UTC. Must NOT be in the past.
- end_date_time: End date/time, same format and timezone rule as start_date_time. Must NOT
    be in the past and must be after start_date_time.
- classes_limit: Maximum number of classes to return.
- rent_day_classes: If True, only return rent day classes. Only classes that actually carry
    a complimentary allocation come back, so never describe a class as complimentary unless
    it came from a rent_day_classes=True search.
</args>

Fitness classes are paid with points or a fitness credit only; card payments and Bilt Cash are not accepted here, so never offer to charge a card. Price text mentioning Bilt Cash means Bilt app checkout only, not booking here.

```json
{
  "type": "object",
  "properties": {
    "merchant_catalog_id": {
      "type": "string"
    },
    "start_date_time": {
      "type": "string"
    },
    "end_date_time": {
      "type": "string"
    },
    "classes_limit": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "rent_day_classes": {
      "anyOf": [
        {
          "type": "boolean"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "merchant_catalog_id",
    "start_date_time",
    "end_date_time"
  ],
  "additionalProperties": false
}
```

## book_fitness_class

Book one fitness or workout class at a studio such as Barry's or SoulCycle for the member, after the AI client confirms details and payment. Only PAY_WITH_POINTS or USE_CREDIT are supported; USE_CREDIT needs credit_instance_id from get_fitness_credit. Card payments, Rent Day seats and Bilt Cash are not supported. Use bilt_class_id from get_classes_at_location or get_fitness_class_details. seat_id and one numeric add_ons id can come from class details. The first call executes directly. Never retry a booking timeout without checking upcoming bookings.

```json
{
  "type": "object",
  "properties": {
    "bilt_class_id": {
      "type": "string"
    },
    "payment_method": {
      "type": "string"
    },
    "seat_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "add_ons": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "credit_instance_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_message": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "bilt_class_id",
    "payment_method"
  ],
  "additionalProperties": false
}
```

## get_user_trips

<summary>Retrieves the user's trips with trip-level metadata, including the trip UUID and managedBy field needed to determine travel-advisor eligibility.</summary>

<when_to_use>
- You need a trip UUID (e.g. before calling get_trip_advisor_link).
- You need to check whether any of the user's trips were arranged by a Bilt
  travel advisor (`managedBy == "ADVISOR"`).
- The user references "my trip to X" and you need to identify which trip
  they mean before taking a trip-scoped action.
</when_to_use>

<important>
- This is the source of truth for `trip.id` (a UUID) and `trip.managedBy`.
  Use this `id` field whenever a tool needs a `trip_id`; hotel quote ids
  (e.g. `quo_...`), bookingReferences, and flight booking ids are different
  identifiers and belong to other tools.
- For browsing or managing flight/hotel bookings (cancel, modify, view
  booking details), use get_travel_bookings — it returns booking ids that
  this tool intentionally omits.
</important>

<args>
- view: Trip filter view. One of "active", "past", "canceled". When omitted, both active and past trips are fetched and merged so eligibility flags reflect the full advisor history; pass an explicit view only when you need to scope to one of those buckets.
- limit: Maximum number of trips to return per view (1-200). Defaults to 200.
</args>

```json
{
  "type": "object",
  "properties": {
    "view": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "limit": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_trip_receipt

<summary>Download the receipt PDF for a specific trip and return a download URL.</summary>

<when_to_use>
- User asks for a receipt for a trip they booked through Bilt Travel
- User wants to download a trip receipt or booking confirmation
- User needs a receipt for expense reporting or reimbursement
- User asks "can I get a receipt for my trip"
</when_to_use>

<when_not_to_use>
- User wants to view trip details without needing a receipt - use get_user_trips or get_travel_bookings
- User is asking about a Bilt card statement - use get_bilt_card_statement
- User wants to cancel or modify a booking - use the cancellation/modification tools
</when_not_to_use>

<important>
- MANDATORY PRE-CALL SEQUENCE:
  1. Call get_user_trips() to retrieve the user's trip list, unless it has
     already returned in this conversation and you have a confirmed trip `id`
     from its results.
  2. If the user has MORE THAN ONE trip, you MUST ask the user which trip they
     want a receipt for BEFORE calling this tool. List the trip destinations
     and dates so they can choose. Do NOT automatically pick a trip — always
     confirm with the user when multiple trips exist.
  3. If the user has exactly one trip, you may proceed without asking.
  4. Pass the `id` (UUID) from get_user_trips() — hotel quote ids, bookingReferences,
     and flight booking ids are different identifiers and belong to other tools.
- A `tripId` seen in get_travel_bookings, get_hotel_booking_details, or
  get_flight_booking_details output does NOT satisfy this prerequisite. Call
  get_user_trips() first, then pass the matching `id` from its results.
- NEVER call this tool without a valid trip_id obtained from get_user_trips().
- If this tool times out, retry the same call once. If it times out again, tell
  the user receipt generation is temporarily slow and to try again shortly — do
  not retry a third time.
</important>

<args>
- trip_id: The trip UUID returned by get_user_trips().
</args>

Member trips are booked through Bilt Travel: for a receipt for their own hotel stay or flight, use this (after get_user_trips) before suggesting email, even if they don't say Bilt.

```json
{
  "type": "object",
  "properties": {
    "trip_id": {
      "default": "",
      "type": "string"
    }
  },
  "additionalProperties": false
}
```

## get_booking_support_link

<summary>Get a link to connect the user with booking support for an existing booking — the member's assigned travel advisor for Home Away From Home (HAFH) bookings, or a Duffel travel specialist otherwise.</summary>

<when_to_use>
- User wants to MODIFY a booking and the modification flow cannot do it online (e.g., the booking is not eligible for online modification) - a specialist can take it further. If the booking's own conditions or fare rules block the change, do NOT use this tool: explain the limit and offer the alternatives the booking supports instead.
- User wants to CANCEL a booking and the cancellation flow says it cannot be cancelled online - hand off with this tool. If the booking's own conditions block a refund (non-refundable fare, expired refund windows), do NOT use this tool: explain the limit and offer alternatives (e.g., a change, if allowed).
- User wants an exception or waiver beyond their booking's stated policy (e.g., a refund on compassionate or extenuating grounds) - a specialist can request it.
- User has an AIRLINE CREDIT or FLIGHT CREDIT from a cancelled/changed flight and wants help using it
- User was issued a CREDIT REFUND by an airline and wants to redeem or apply it
- User mentions they received a credit from an airline due to a cancellation, delay, or schedule change
- User needs help with a complex booking issue that requires human assistance
- Any situation where the automated cancellation/modification flow cannot help the user
- User needs to contact the booking provider (hotel or airline) about an existing booking (e.g., requesting confirmation emails, receipts, or invoices)
- User has any booking-related request that no available tool can fulfill — prefer this tool over fabricating links or suggesting manual steps when a booking_id is available
</when_to_use>

<when_not_to_use>
- User asks to chat with, reach, or message their travel advisor (e.g. "Virtuoso travel advisor" or "use the virtuoso concierge") - use the advisor-chat handoff, not this booking-issue tool, even when a booking is in context. On the Bilt member concierge that is get_trip_advisor_link via the travel_trips skill (call get_user_trips first for the trip UUID); on the travel client surface it is escalate_to_advisor.
- User just wants to VIEW their booking details - use get_travel_bookings instead
- User just wants to be taken to / open / view a trip (not a booking problem) - surface that trip's `view_markdown_link` from get_user_trips instead. This tool's link opens the Duffel travel-specialist chat, so using it for plain navigation pops the support chat unexpectedly.
- User wants to cancel a REFUNDABLE booking - use the cancellation flow
- User wants to modify or cancel and the booking's own conditions already answer it (non-refundable fare, fare rules disallow changes, refund window expired) - explain the limit and offer alternatives yourself; nobody can override the booking's policy, so a handoff only makes the member repeat themselves. (A member explicitly asking for a waiver beyond that policy is different — that's a when_to_use case.)
- A tool failed with a transient or service error (timeout, outage, rate limit) - advise the user to try again in a few minutes rather than handing off; a specialist cannot fix a temporary outage either
- User is searching for new flights or hotels - use search tools
- User is asking about Bilt LOYALTY travel credits (card benefit) - those are handled by the loyalty_rewards_agent
- User wants to retroactively apply Travel Credits or Bilt Cash to an existing booking - this is NOT possible and a travel specialist CANNOT do this either. Travel Credits and Bilt Cash must be selected during the booking checkout flow and cannot be applied after the fact. Inform the user directly instead of handing off.
- User has questions about Travel Credits or Bilt Cash on a booking (e.g., credits not applied correctly, wrong credit amount, credit stacking issues, or any credit/cash discrepancy) - a travel specialist cannot help with these. Instead, escalate to general support using escalate_to_quiq with tag="points-and-rewards".
- User encountered an error while trying to MAKE a new booking (e.g., "Something went wrong" during checkout, payment failure, fare not available). Since there is no confirmed booking yet, advise the user to try again or choose a different option. Travel specialists can only assist with existing confirmed bookings.
</when_not_to_use>

<important>
- booking_id MUST be the booking's internal `id` — the hotel quoteId or the flight booking id. Use the `id` field from get_travel_bookings(), or the quote_id you already passed to get_hotel_booking_details() / get_flight_booking_details(). It is NOT the member-facing `bookingReference`.
- If get_travel_bookings() returned nothing for the booking the user means, it may be a past or cancelled trip — call get_travel_bookings(include_past=True, include_cancelled=True) before this tool.
- You MUST always use this tool to get the link. NEVER write or guess a link yourself — only this tool produces valid URLs.
- For an active Home Away From Home (HAFH) booking this tool returns the member's travel-advisor link instead of the travel-specialist link — HAFH stays are advisor-managed, so their booking issues go to the assigned advisor. Present that link as "your travel advisor".
</important>

<args>
- booking_id: The booking's internal `id` (hotel quoteId or flight booking id), as returned by get_travel_bookings() or passed to get_hotel_booking_details() / get_flight_booking_details(). Not the bookingReference.
- booking_type: Either "hotel" or "flight".
</args>

```json
{
  "type": "object",
  "properties": {
    "booking_id": {
      "type": "string"
    },
    "booking_type": {
      "type": "string"
    }
  },
  "required": [
    "booking_id",
    "booking_type"
  ],
  "additionalProperties": false
}
```

## get_travel_bookings

<summary>Retrieves all travel bookings for the user including flights and hotels.</summary>

<when_to_use>
Use for booking lists, booking details, cancellation prep, or questions about upcoming travel.
</when_to_use>

<when_not_to_use>
- Member asks whether a flight is on time, delayed or landing, or its gate, by flight number ("Is AA100 on time today?") — use get_flight_status, which works whether or not the member booked it.
- Member asks about airline credits from a cancelled or changed flight — use get_airline_credits.
</when_not_to_use>

<important>
- This is the FIRST tool to call for ANY booking management request.
- By default, only upcoming bookings are returned. Set include_past=True ONLY when the user
  explicitly asks about a past trip (e.g. "show my past bookings", "what was my last trip?").
- Cancelled bookings are hidden by default. Set include_cancelled=True ONLY when the user
  explicitly asks about cancelled bookings (e.g. "show my cancelled bookings", "what bookings did I cancel?").
</important>

<args>
- limit: Maximum number of bookings to return. Defaults to 20.
- include_completed: Whether to include completed bookings. Defaults to False.
- booking_type: Filter results by booking type. Valid values: "HOTEL", "FLIGHT", "CAR".
    If not provided, all booking types are returned.
- intent: The user's intent for retrieving bookings. Valid values: "cancel", "modify", "view".
    When "cancel" or "modify", the upcoming lists hold only CONFIRMED bookings; the most
    recent past and cancelled bookings are also returned, marked cancellable=false.
    When "view", bookings are sorted by status with confirmed bookings first, then cancelled.
    Defaults to "view".
- include_past: Whether to include past bookings in the response.
    Only set to True when the user explicitly asks about past or previous trips.
- include_cancelled: Whether to include cancelled bookings in the response.
    Only set to True when the user explicitly asks about cancelled bookings.
</args>

```json
{
  "type": "object",
  "properties": {
    "limit": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "include_completed": {
      "anyOf": [
        {
          "type": "boolean"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "booking_type": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "intent": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "include_past": {
      "default": false,
      "type": "boolean"
    },
    "include_cancelled": {
      "default": false,
      "type": "boolean"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_travel_refund_status

<summary>Retrieves refund status and details for a cancelled travel booking.</summary>

<when_to_use>
- User asks about a refund: "Was my refund processed?", "Did I get my money back?"
- User asks about refund amount: "How much was I refunded?", "What was refunded to my card?"
- User asks about refund timeline: "When was my refund issued?", "When will I get my refund?"
- User asks about refund method: "How will my refund be processed?", "Will I get points or cash back?"
- User asks about a cancelled booking's financials: "What happened with my cancelled flight payment?"
- User asks if their trip has been refunded
</when_to_use>

<important>
- You must call get_travel_bookings() FIRST to get the id, then pass it here along with the booking_type ("FLIGHT" or "HOTEL").
- Pass the `id` field verbatim. NEVER pass the `bookingReference` (the user-facing confirmation number).
- For hotels, the id from get_travel_bookings is the quoteId (NOT the member-facing booking reference).
</important>

<args>
- booking_id: The id from get_travel_bookings. For hotels this is the quoteId, not the member-facing booking reference.
- booking_type: Type of booking. Must be "FLIGHT" or "HOTEL".
</args>

```json
{
  "type": "object",
  "properties": {
    "booking_id": {
      "type": "string"
    },
    "booking_type": {
      "type": "string"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "booking_id",
    "booking_type"
  ],
  "additionalProperties": false
}
```

## get_flight_booking_details

<summary>Retrieves detailed information about a specific flight booking, including real-time flight status.</summary>

<when_to_use>
- User asks for details on a specific flight: "Show details on my London flight", "More info on my flight"
- User wants to see passengers, itinerary, or booking status for a flight
- User asks about real-time flight status: "Is my flight on time?", "Is my flight delayed?"
</when_to_use>

<important>
- You must call get_travel_bookings() FIRST to get the quote_id, then pass it to this tool.
</important>

<args>
- quote_id: Quote/booking ID for the flight reservation.
</args>

```json
{
  "type": "object",
  "properties": {
    "quote_id": {
      "type": "string"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "quote_id"
  ],
  "additionalProperties": false
}
```

## get_flight_status

<summary>Looks up the live status of any flight by airline code, flight number, and departure date — whether or not the member booked it.</summary>

<when_to_use>
- Member asks about a flight by its number: "Is UA123 on time today?", "Where is AA100 landing?", "What gate is DL45 at?"
- Member gives a flight number, even for their own flight ("Is my UA123 on time?") — call this directly; do not look up bookings first.
- Member asks about someone else's flight, e.g. a flight they are picking someone up from
</when_to_use>

<when_not_to_use>
- The member asks about their own booked flight without giving a flight number ("Is my flight on time?") — use get_flight_booking_details, which already carries live status per segment.
</when_not_to_use>

<important>
- Ask for the flight number and date if the member has not given them; "today" or "tomorrow" means that date where the flight departs.
</important>

<args>
- airline_code: 2-character IATA airline code, e.g. "UA".
- flight_number: Digits of the flight number, e.g. "123".
- departure_date: Scheduled departure date (YYYY-MM-DD) in the origin airport's local time.
- origin: 3-letter IATA departure airport, to narrow a flight number that flies several legs.
- destination: 3-letter IATA arrival airport, to narrow a flight number that flies several legs.
</args>

Use this instead of web search for a flight's live status, delay or gate, even if the member doesn't say Bilt.

```json
{
  "type": "object",
  "properties": {
    "airline_code": {
      "type": "string"
    },
    "flight_number": {
      "type": "string"
    },
    "departure_date": {
      "type": "string"
    },
    "origin": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "destination": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "airline_code",
    "flight_number",
    "departure_date"
  ],
  "additionalProperties": false
}
```

## get_airline_credits

<summary>Get the user's available airline credits from cancelled or changed flights.</summary>

<when_to_use>
- When a user mentions having airline credits, travel credits from a cancelled flight, or a credit issued by an airline
- When the user wants to use a credit toward a new flight booking
- When the user asks whether they have any airline or flight credits from cancelled or changed flights, e.g. "Do I have any airline credits from cancelled flights?" — call this in addition to any loyalty-credit lookup, since Bilt-issued credits do not include airline-issued ones
</when_to_use>

Use this, not email, when the member asks whether they have airline or travel credits from cancelled or changed flights, even if they don't say Bilt.

```json
{
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

## get_priority_pass_link

<summary>Get the Priority Pass link for the current platform.</summary>

<when_to_use>
- When a Palladium cardholder asks about Priority Pass, lounge access, or airport lounges
- When you want to proactively suggest Priority Pass lounges to a Palladium cardholder during a travel conversation
</when_to_use>

<when_not_to_use>
- When the user is NOT a Palladium cardholder (cardProduct is not "Palladium")
- When Priority Pass is not relevant to the conversation
</when_not_to_use>

```json
{
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

## get_hotel_booking_details

<summary>Retrieves details for a specific hotel booking.</summary>

<when_to_use>
- User asks for hotel booking details: "Show details on my Rome hotel", "Info on my hotel reservation"
- User wants to see check-in/out dates, room type, or booking status
- User asks for the hotel's confirmation number or booking reference (e.g. to check in with the hotel directly)
- User asks about payment methods: "How did I pay for my hotel?", "Did I use Bilt Cash or travel credits?"
</when_to_use>

<important>
- You must call get_travel_bookings() FIRST to get the hotel's id field (this is the quoteId), then pass it to this tool.
- ONLY for existing bookings. Do NOT pass an accommodation id (acc_…) parsed from a hotel listing/search URL — that identifies a hotel to shop, not a booking. For a listing URL (.../travel/hotel/acc_…?checkInDate=…), use travel_hotel_room_rates with the acc_ id and the URL's dates instead.
</important>

<args>
- quote_id: The hotel quote ID (the id field from get_travel_bookings). This is NOT the member-facing booking reference.
</args>

```json
{
  "type": "object",
  "properties": {
    "quote_id": {
      "type": "string"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "quote_id"
  ],
  "additionalProperties": false
}
```

## travel_hotels_get_search_autocomplete

<summary>Gets autocomplete suggestions for hotel and city search.</summary>

<when_to_use>
- Use this FIRST when user mentions a city/hotel (e.g., "Hotels in Paris").
- Returns two types of results with DIFFERENT next steps:
  1. city_options: Use city_options[].search_id with travel_hotel_search to search hotels in that city.
  2. hotel_options: Use hotel_options[].hotel_id with travel_hotel_room_rates to get rates for that specific hotel.
</when_to_use>

<args>
- query: Search query - can be a city name or hotel name.
</args>

```json
{
  "type": "object",
  "properties": {
    "query": {
      "type": "string"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "query"
  ],
  "additionalProperties": false
}
```

## travel_hotel_search

<summary>Search for hotels by city location and dates.</summary>

<important>
- Call travel_hotels_get_search_autocomplete FIRST to get search_id, then ALWAYS call this
  tool before presenting any hotel results — do NOT present hotels from autocomplete results
  alone.
- CRITICAL: search_id MUST be copied verbatim from city_options[].search_id returned by
  travel_hotels_get_search_autocomplete. Never fabricate, guess, or reuse a search_id from
  an earlier search. Do NOT pass a hotel_id from hotel_options here — use
  travel_hotel_room_rates with the hotel_id instead.
- "Virtuoso" properties, benefits, and rates all refer to Bilt's "Home Away from Home"
  (HAFH) collection — set only_hafh=True to return exclusively Home Away from Home
  properties.
- When the user does not specify a year for dates, use the current year from the session
  context; only use next year if the date has already passed this year.
- Dates must be strict YYYY-MM-DD (e.g., "2026-05-15"). Convert friendlier inputs like "May
  15", "5/15", "05-15-2026", or datetimes with a time component before calling.
- Booking window is about 330 days (~11 months) ahead. When the requested dates are
  plausibly in range, call this tool and rely on its own validation rather than estimating
  the cutoff yourself.
- num_guest_adults must always be >= num_rooms (at least 1 guest per room). If the user
  requests more rooms than guests, set num_guest_adults equal to num_rooms.
- If the user gives a single date, default to a 1-night stay (check_out_date =
  check_in_date + 1 day).
</important>

<args>
- status_message: A brief, conversational message (1-2 sentences) explaining what you're about to do. Naturally reference the user's specifics — location, dates, preferences — while describing the action. Example: "Pulling up hotels in Paris for March 15-22 and comparing rates across properties." Keep it warm and natural, not robotic.
- search_id: City/location search ID — copied verbatim from city_options[].search_id in the latest travel_hotels_get_search_autocomplete result. Do NOT use a hotel_options[].hotel_id here, and do NOT fabricate or reuse one from an earlier search.
- check_in_date: Check-in date in strict YYYY-MM-DD format (e.g., "2026-05-15"). Must be fewer than 330 days from today.
- check_out_date: Check-out date in strict YYYY-MM-DD format (e.g., "2026-05-16"). Must be after check_in_date and fewer than 330 days from today.
- num_guest_adults: Number of adult guests. Defaults to 2. MUST be >= num_rooms (at least 1 guest per room). If the user says "2 rooms" but doesn't specify guests, use num_guest_adults=2 (one per room).
- num_rooms: Number of rooms. Defaults to 1. Never set num_rooms higher than num_guest_adults.
- amenities: Comma-separated list of amenities to filter by.
- min_rating: Minimum star rating (1-5). Defaults to 3.
- offset: Pagination offset to fetch additional pages of results. Page size is 20. For the first call on a new search, omit this parameter (it defaults to 0). To fetch the next page, set offset=20; for page 3, set offset=40; and so on. Only advance offset when the PREVIOUS response for the same search_id returned remaining_count > 0.
  On 'more', repeat the same search_id, dates, guest/room counts and filters (only_hafh, min_rating, amenities); if the cache was evicted, the search is rerun from those arguments.
- only_hafh: When True, only return Home Away from Home properties. Set this to True when the user asks for "Virtuoso" properties, "Virtuoso benefits", or "Virtuoso rates". Defaults to False.
</args>

```json
{
  "type": "object",
  "properties": {
    "status_message": {
      "type": "string"
    },
    "search_id": {
      "type": "string"
    },
    "check_in_date": {
      "type": "string"
    },
    "check_out_date": {
      "type": "string"
    },
    "num_guest_adults": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "num_rooms": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "amenities": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "min_rating": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "offset": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "only_hafh": {
      "anyOf": [
        {
          "type": "boolean"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "status_message",
    "search_id",
    "check_in_date",
    "check_out_date"
  ],
  "additionalProperties": false
}
```

## travel_hotel_room_rates

<summary>Get available room rates for a specific hotel.</summary>

<important>
- Call this AFTER travel_hotel_search to get actual room pricing and availability for hotels from search results.
- Also use this directly with hotel_id from hotel_options when the user searched for a specific hotel via travel_hotels_get_search_autocomplete (skip travel_hotel_search in that case).
- Call IN PARALLEL for top 3-5 hotels to save time (not sequentially).
- When the user does not specify a year for dates, use the current year from the session context. Only use next year if the date has already passed this year.
- Dates should be in strict YYYY-MM-DD format (e.g., "2026-05-15"). Convert friendlier inputs like "May 15", "5/15", "05-15-2026", or datetimes with a time component into YYYY-MM-DD before calling.
- Booking window: hotels can be searched up to about 330 days (~11 months) ahead. When the requested dates are plausibly in range, call this tool and rely on its own validation rather than estimating the cutoff yourself.
- If the user gives a single date, default to a 1-night stay (check_out_date = check_in_date + 1 day).
</important>

<args>
- hotel_id: Hotel ID from travel_hotel_search results (hotel_id field) or from travel_hotels_get_search_autocomplete hotel_options (hotel_id field).
- check_in_date: Check-in date in strict YYYY-MM-DD format (e.g., "2026-05-15"). Must be fewer than 330 days from today.
- check_out_date: Check-out date in strict YYYY-MM-DD format (e.g., "2026-05-16"). Must be after check_in_date and fewer than 330 days from today.
- num_guest_adults: Number of adult guests. Defaults to 2.
- num_rooms: Number of rooms. Defaults to 1.
</args>

```json
{
  "type": "object",
  "properties": {
    "hotel_id": {
      "type": "string"
    },
    "check_in_date": {
      "type": "string"
    },
    "check_out_date": {
      "type": "string"
    },
    "num_guest_adults": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "num_rooms": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "hotel_id",
    "check_in_date",
    "check_out_date"
  ],
  "additionalProperties": false
}
```

## travel_flights_airport_search

<summary>Search for airports by name, city, or IATA code.</summary>

<when_to_use>
- Use this FIRST when user mentions a city/airport for flights (e.g., "NYC to LA").
- Pass every city/airport that needs resolving in ONE call — an origin and a
  destination together — never resolve them one lookup at a time.
- Returns IATA codes needed for flight searches.
</when_to_use>

<when_not_to_use>
- Do not use for BLADE or helicopter requests; load_skill("travel_blade") instead.
</when_not_to_use>

<args>
- queries: Airport lookups to resolve — one entry per city, airport name, or IATA
  code (e.g., ["NYC", "LA"]).
</args>

```json
{
  "type": "object",
  "properties": {
    "queries": {
      "items": {
        "type": "string"
      },
      "type": "array"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "queries"
  ],
  "additionalProperties": false
}
```

## travel_flights_search

<summary>Search for available flights between airports.</summary>

<important>
- Call travel_flights_airport_search FIRST to get IATA codes — pass origin and
  destination cities in one call when both need resolving — then use this tool.
- When the user does not specify a year for dates, use the current year from the session
  context; only use next year if the date has already passed this year.
- For flight modifications or disruption rebooking, set for_booking_id to the booking ID.
  The tool automatically filters results to the same airline as the original booking — no
  need to set airline_brand manually.
- Dates must be strict YYYY-MM-DD (e.g., "2026-05-15"). Convert friendlier inputs like "May
  15", "5/15", "05-15-2026", or datetimes with a time component before calling.
- Booking window is about 365 days (~12 months) ahead. When the requested dates are
  plausibly in range, call this tool and rely on its own validation rather than estimating
  the cutoff yourself; only when dates are clearly further out, tell the user the search
  reaches about 365 days ahead and offer the latest in-range dates.
</important>

<when_not_to_use>
- Do not use for BLADE or helicopter flights; load_skill("travel_blade") instead.
</when_not_to_use>

<args>
- status_message: A brief, conversational message (1-2 sentences) explaining what you're about to do. Naturally reference the user's specifics — destinations, dates, preferences — while describing the action. Example: "Searching round-trip flights from JFK to LAX for March 15-22 to find the best options for you." Keep it warm and natural, not robotic.
- origin: Origin airport IATA code (e.g., "JFK").
- destination: Destination airport IATA code (e.g., "LAX").
- departure_date: Departure date in strict YYYY-MM-DD format (e.g., "2026-05-15"). Must be within 365 days from today.
- return_date: Return date in strict YYYY-MM-DD format (e.g., "2026-05-22") for round trips. Must be on or after departure_date and within 365 days from today.
- adults: Number of adult passengers. Defaults to 1.
- children: Number of children (2-11 years). Defaults to 0.
- infants: Number of infants (under 2 years). Defaults to 0.
- cabin_class: Cabin class. Defaults to "economy". When set to "economy", results include basic economy and main economy fares as well.
- max_connections: Maximum number of connections (0=direct only, 1, or 2). Optional — only set when the user explicitly requests a limit on stops.
- airline_brand: Filter results to a specific airline. Optional — only set when the user explicitly requests a specific airline. For modifications, use for_booking_id instead (the tool handles airline filtering automatically). Common values: "Aer Lingus", "Air Canada", "Air France", "Air Serbia", "Alaska Airlines", "American Airlines", "ANA", "APG Airlines", "Asiana Airlines", "Avianca", "British Airways", "Delta Air Lines", "EgyptAir", "Finnair", "French bee", "Hawaiian Airlines", "Iberia", "ITA", "JAL", "JetBlue Airways", "KLM", "LATAM Airlines", "Lufthansa", "Porter Airlines", "Southwest Airlines", "TAP Air Portugal", "Turkish Airlines", "United Airlines", "Virgin Atlantic".
- offset: Pagination offset to fetch more results. Page size is 20, so use offset=20 for page 2, offset=40 for page 3, etc. Only use if the previous response had remaining_count > 0.
- airline_credit_ids: List of airline credit IDs from get_airline_credits to filter results to flights where the credit can be applied, and to see credit-adjusted pricing.
- for_booking_id: The booking ID when searching for modification or disruption rebooking alternatives. When set, the tool automatically filters results to the same airline as the original booking (looked up from get_flight_booking_details). You must call get_flight_booking_details first so the airline is available. Optional for new searches, REQUIRED for modifications.
- preferred_airline: The user's preferred airline from their travel preferences. When set, the response includes a separate "preferred_airline_offers" section with up to 5 top results from that airline, alongside the overall best-ranked results. This does NOT filter the main results — it adds a highlighted section so you can present both. Set this when the user's travel preferences indicate a preferred airline. Uses the same values as airline_brand.
- departure_time_after: Filter results to flights departing at or after this local time. Format: "HH:MM" in 24-hour time (e.g., "21:00" for 9 PM, "08:00" for 8 AM). Compares against the outbound flight's departure time in the origin city's local timezone. Use when the user expresses a time-of-day preference such as "red-eye", "late-night flight", "leave after 8pm". When combined with departure_time_before and the after time is later than the before time, uses wrap-around logic (e.g. after="21:00" + before="05:00" matches 9 PM-4:59 AM).
- departure_time_before: Filter results to flights departing strictly before this local time. Format: "HH:MM" in 24-hour time (e.g., "05:00" for 5 AM, "14:00" for 2 PM). Combine with departure_time_after for wrap-around windows like red-eyes (after="21:00" + before="05:00" captures 9 PM through 4:59 AM).
</args>

```json
{
  "type": "object",
  "properties": {
    "status_message": {
      "type": "string"
    },
    "origin": {
      "type": "string"
    },
    "destination": {
      "type": "string"
    },
    "departure_date": {
      "type": "string"
    },
    "return_date": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "adults": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "children": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "infants": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "cabin_class": {
      "anyOf": [
        {
          "enum": [
            "economy",
            "premium_economy",
            "business",
            "first",
            "basic_economy"
          ],
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "max_connections": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "airline_brand": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "offset": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "airline_credit_ids": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "for_booking_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "preferred_airline": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "departure_time_after": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "departure_time_before": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "status_message",
    "origin",
    "destination",
    "departure_date"
  ],
  "additionalProperties": false
}
```

## search_airport_lounges

<summary>Search for Priority Pass lounges at a specific airport.</summary>

<when_to_use>
- When a Palladium cardholder asks about lounges at a specific airport (e.g., "What lounges are at JFK?", "Any lounges at LAX Terminal 5?")
- When you know the user's departure or connection airport and want to proactively tell them about available lounges
- After a flight search or booking, to surface lounge options at the departure/connection airports
</when_to_use>

<when_not_to_use>
- When the user is NOT a Palladium cardholder (cardProduct is not "Palladium")
- When you don't know which airport the user is asking about — use travel_flights_airport_search first to resolve the IATA code
- When the user is asking general questions about Priority Pass membership — use get_priority_pass_link instead
</when_not_to_use>

<args>
- airport_code: IATA airport code (e.g., "JFK", "LAX", "LHR"). Use travel_flights_airport_search first if you only have a city name.
- guest_passes: set true only when the member asks where they can use QR guest passes (3rd/4th guests) — filters out the lounges that don't accept them. Leave unset for all other lounge questions.
</args>

```json
{
  "type": "object",
  "properties": {
    "airport_code": {
      "type": "string"
    },
    "guest_passes": {
      "anyOf": [
        {
          "type": "boolean"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "airport_code"
  ],
  "additionalProperties": false
}
```

## get_trip_advisor_link

<summary>Get a link to connect the user with their assigned travel advisor for a specific trip.</summary>

<when_to_use>
- User explicitly asks to chat with their travel advisor about a specific trip
- User asks to speak with their advisor: "connect me with my travel advisor"
- User has questions about a trip that require advisor assistance
</when_to_use>

<when_not_to_use>
- User wants help with a booking modification or cancellation - use get_booking_support_link instead (for HAFH bookings it returns this advisor link automatically)
- User is searching for new flights or hotels - use search tools
- User just wants to VIEW their booking details - use get_travel_bookings instead
- You do not know which trip the user is referring to - ask the user first
</when_not_to_use>

<important>
- MANDATORY PRE-CALL SEQUENCE:
  1. Call get_user_trips() to retrieve the user's trip list.
  2. Filter results to trips where isAdvisorEligible is true (internal signal —
     never quote field names or code conditions to the member).
  3. If zero advisor-managed trips exist, do NOT call this tool. Tell the member
     that Travel Advisors come with Home Away from Home bookings for Gold and
     Platinum members and none of their current trips has an advisor attached.
  4. If one or more advisor-managed trips exist, confirm which trip the member is
     asking about, then pass its UUID as trip_id.
  5. Pass the `id` (UUID) from get_user_trips() — hotel quote ids, bookingReferences,
     and flight booking ids are different identifiers and belong to other tools.
- NEVER call this tool on self-booked or flight-only trips that have no advisor attached.
- NEVER call this tool without a valid trip_id obtained from step 4 above.
- Use this tool reactively, only when the user explicitly asks to connect with their travel advisor.
- This is for the INTERNAL travel advisor (a real person who helps plan trips), separate from the external Duffel travel specialist; booking modification and cancellation issues go through get_booking_support_link, which routes HAFH bookings to this advisor automatically.
- When the user is having trouble reaching or contacting their Virtuoso travel advisor, escalate to general support via escalate_to_quiq with tag="points-and-rewards" — that's the right surface for advisor-contact issues, while get_booking_support_link is scoped to booking issues.
- Always use this tool to obtain the link — only it produces valid URLs for the user's platform.
</important>

<args>
- trip_id: The trip UUID returned by get_user_trips().
</args>

```json
{
  "type": "object",
  "properties": {
    "trip_id": {
      "default": "",
      "type": "string"
    }
  },
  "additionalProperties": false
}
```

## get_rent_day_links

<summary>Get links to the Rent Day Benefits page AND the Rent Free game in one call.</summary>

<when_to_use>
Use for general Rent Day or Rent Free questions, or when you need the live Rent Day and Rent Free links.
Pair with lookup_bilt_knowledge(categories=["rent_day"]) for prize tiers, timing, and game mechanics.
</when_to_use>

<when_not_to_use>
- User asks about their personalized Rent Day OFFERS (point multipliers,
  transfer bonuses with specific values) — use get_rent_day_offers_info
  instead (or in addition, if they also want the link).
</when_not_to_use>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_rent_day_offers_info

<summary>Look up the member's current Rent Day offers and benefits for the upcoming or current Rent Day.</summary>

<important>
ALWAYS use this tool — NOT lookup_bilt_knowledge — when the user asks about their
current Rent Day offers, Rent Day promotions, or what Rent Day benefits are available
to them right now. This returns LIVE, PERSONALIZED offer data from the offers API
including timing, enrollment windows, and eligibility. Knowledge files contain general
Rent Day information but NOT personalized offer details.

Examples that MUST use this tool:
- "What Rent Day offers do I have?"
- "What benefits are available this Rent Day?"
- "Are there any Rent Day promotions right now?"
- "What can I do on Rent Day?"
</important>

<when_to_use>
- User asks about their current Rent Day offers or promotions
- User asks what Rent Day benefits are available to them
- User asks about Rent Day double points or special offers
- User wants to know what they can do or redeem on Rent Day
</when_to_use>

<when_not_to_use>
- User asks about a specific partner's transfer ratio or transfer bonus (e.g.
  "is there a transfer bonus for Hilton?", "which partners have a transfer bonus
  right now?") — use get_transfer_partners, which returns the LIVE per-partner
  transfer ratio and activeBonus. This tool does not carry per-partner transfer
  ratios. It IS the source for Rent Day-exclusive partner offers that are not a
  transfer ratio change (e.g. a partner elite status offer), so still call it for
  partner status questions.
- User asks general questions about what Rent Day IS, the Rent Free game, or who this month's celebrity is — use get_rent_day_links + lookup_bilt_knowledge(categories=["rent_day"]) together (this tool returns personalized OFFERS, not the celebrity or general overview)
- User wants the Rent Day page link or Rent Free game link — use get_rent_day_links
- User asks about general cardholder offers (not Rent Day specific) — this tool only covers Rent Day offers
- User asks about dining-specific earning rates — this tool only covers Rent Day offers
</when_not_to_use>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_cardholder_offers_info

<summary>Look up the member's Mastercard-level cardholder benefits from the benefits API.</summary>

<important>
This tool returns Mastercard-level cardholder benefits (e.g., credits, discounts)
from the benefits/offers API. Do NOT use this for rolling weekly targeted offers
or activation promotions — those come from get_loyalty_user via the targetedOffers
array.
</important>

<when_to_use>
- User asks about Mastercard-level cardholder benefits or perks
- User asks about credits, discounts, or partner benefits tied to their card
</when_to_use>

<when_not_to_use>
- Rolling weekly targeted offers or activation promotions — use get_loyalty_user
- Dining-specific earning rates — this tool only covers Mastercard-level cardholder benefits
- Bilt Cash redemptions or monthly benefit credits ("unlock a $X credit",
  "$X dining credit", "monthly benefit") — use get_bilt_cash_info (the
  semi-annual Hotel Credit is also not a cardholder offer — its live
  balance comes from get_loyalty_credit)
- General loyalty account info (points, tier) — use get_loyalty_user
- Past offer activity or history — use get_loyalty_activity
- Specific merchant or restaurant offers — this tool only covers Mastercard-level cardholder benefits
</when_not_to_use>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_loyalty_memberships

<summary>Retrieves the user's currently linked loyalty program memberships with human-readable names.</summary>

<important>
- To check whether a specific airline or hotel is a Bilt transfer partner, use
  get_transfer_partners instead — this tool only lists programs the user has linked.
</important>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_point_transfer

<summary>Retrieves point transfer history and options including completed transfers, pending transfers, and conversion rates.</summary>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_status_matches

<summary>Retrieves the status matches the member has ALREADY claimed or activated.</summary>

<when_not_to_use>
NEVER use this tool to determine what status match offers are AVAILABLE to
the member — it only reports matches they already hold, so an empty result
means "none claimed yet", NOT "no offer exists". Use
get_status_matches_eligibility for what the member can activate right now,
and get_rent_day_offers_info for Rent Day-exclusive partner status offers.
</when_not_to_use>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_status_matches_eligibility

<summary>Retrieves the status match offers the member can activate right now, and which they are eligible for.</summary>

<when_to_use>
ALWAYS call this tool — not knowledge, not get_status_matches — before
telling a member which status match offers they can activate right now
with a specific partner (Accor, Flying Blue, Virgin Voyages, Hilton,
etc.). Partner status match offers rotate; the live eligibility
response is the only source of truth for what THIS member can
activate. It does not answer whether a partner's program exists or
which tiers it covers — for "does X offer a status match" or "do
Silver members get X" questions, answer from lookup_bilt_knowledge.
Pair it with get_rent_day_offers_info, because a partner status match
is often a Rent Day-exclusive offer that runs for a single rent cycle.
</when_to_use>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_transfer_suggestions

<summary>Generates personalized point transfer suggestions based on the user's tier, points balance, transfer history, and active partner bonuses.</summary>

<when_to_use>
- When the user asks where to transfer their points
- When the user wants to know the best transfer options
- When the user asks about transfer recommendations or suggestions
- When the user wants to maximize the value of their Bilt points
</when_to_use>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_loyalty_activity

Retrieve Bilt Points and Bilt Cash activity history.

<important>
- Use month/year or a custom date range for older periods; `category` and
  `title_contains` filter before the cap.
- Travel-credit redemptions arrive under category `BILT_MC`, not `TRAVEL`:
  filtering `category="TRAVEL"` returns nothing for them and makes a spent
  credit look unspent; housing-unlock debits are likewise `BILT_MC`.
  Find those with `title_contains` plus a date range.
- This is authoritative for Bilt Cash earn/redemption history;
  `get_bilt_cash_info` is only the balance and redemption catalog.
- Welcome-bonus timing: filter around card approval. "Palladium Card
  Welcome Bonus" (points) / "Palladium Card Bilt Cash Deposit" (Cash);
  other titles unverified — match by amount/date and state ambiguity
  instead of guessing.
</important>

<args>
- month: With year; not with start_date/end_date.
- year: With month.
- start_date: ISO-8601, e.g. 2025-01-01T00:00:00Z.
- end_date: ISO-8601; needs start_date.
- category: Case-insensitive.
- title_contains: Case-insensitive.
</args>

```json
{
  "type": "object",
  "properties": {
    "month": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "year": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "start_date": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "end_date": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "category": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "title_contains": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_loyalty_credit

<summary>Retrieves the member's currently available loyalty credits, including travel credits, Hotel Credits, and flight credits.</summary>

<when_to_use>
- Member asks whether a credit is still available or has already been used (e.g. "do I still have my $200 Hotel Credit?", "did I already use my hotel credit?", "how much travel credit do I have left?")
- Member asks about their current Hotel Credit, travel credit, or flight credit balance
- Member asks whether a credit used on a cancelled or refunded booking came back or is usable again (e.g. "I cancelled my hotel booking — is my Hotel Credit back?")
- Before saying whether the member's Hotel Credit for this or an earlier period is available, used, partly left, or can be reissued, including in a follow-up to an earlier answer
</when_to_use>

<when_not_to_use>
- Member asks about credits an airline issued for a cancelled or changed flight ("Do I have any airline credits from cancelled flights?") — use get_airline_credits; this tool only covers Bilt-issued credits.
</when_not_to_use>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_loyalty_user

<summary>Retrieves user loyalty account information including points balance, tier status, Bilt Cash balance, and targeted offers.</summary>

<when_to_use>
- Points balance, tier/status, and general loyalty account details
- Bilt Cash balance (the response includes the user's current Bilt Cash balance)
- Rolling weekly promotions / targeted offers for cardholders
- Questions about activation offers, bonus earning promotions, or weekly offers
</when_to_use>

<when_not_to_use>
- Credit-card transaction history (use the dedicated card transaction tools instead)
- Bilt Cash eligibility or redemption details (use get_bilt_cash_info instead)
- Sign-up bonus spend progress — fastTrackQualifyingSpend does NOT track this;
  use get_signup_bonus_balance instead
</when_not_to_use>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_rent_credit_balance

Read the member's Bilt Rent credit: a rewards credit, in dollars, they can apply toward rent. It is not what they owe; for the rent balance use get_rent_payment_options.

```json
{
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

## get_transfer_partners

<summary>Retrieves all active Bilt transfer partners (airlines and hotels) with their transfer ratios.</summary>

This tool dynamically fetches the current list of transfer partners and, for each
one, probes the live transfer-amount-details endpoint so the returned transferRatio
reflects the real ratio the user would get right now — including active rent-day
bonuses and the user's effective tier/upgrades. Use this instead of relying on
static knowledge; always quote the transferRatio this tool returns rather than a
remembered ratio.

<when_to_use>
- "Where can I transfer my points?"
- "What airline partners does Bilt have?"
- "What hotel partners does Bilt have?"
- "How many transfer partners does Bilt have?"
- "What's the transfer ratio for Accor?"
- "Is there a transfer bonus for [partner] right now?" / "which partners have a
  transfer bonus today?" — the returned transferRatio and activeBonus reflect any
  live Rent Day transfer bonus. Pair it with get_rent_day_offers_info, which
  carries Rent Day-exclusive partner offers (such as an elite status offer) that
  never appear as a transfer ratio here.
- "I want to transfer 12,000 points to United" (pass transfer_amount=12000)
- "Is [airline/hotel] a Bilt transfer partner?" (e.g., "Is Qatar Airways a transfer partner?")
- "Can I transfer points to [airline/hotel]?"
- "Does Bilt work with Alaska Airlines?" / "Can I transfer to Alaska?"
  Alaska Airlines' loyalty program is called Atmos Rewards. Bilt Points transfer to
  Alaska Airlines / Atmos Rewards at a 1:1 ratio.
- "Can I transfer points to Atmos?" / "Is Atmos a transfer partner?"
  Atmos Rewards IS Alaska Airlines' loyalty program. Alaska Airlines is a Bilt transfer partner,
  so Bilt Points CAN be transferred to Alaska Airlines / Atmos Rewards. Separately, the Atmos
  cardholder rent benefit (3X Atmos Points on rent) is an earning perk for using an Atmos-branded
  Visa card to pay rent through Bilt — that benefit is designed specifically for rent payments.
- "Can I earn points on mortgage and transfer to Atmos?" / "Do mortgage payments earn toward Alaska?"
  Yes — members earn Bilt Points on mortgage payments, and those Bilt Points can be transferred to
  Alaska Airlines / Atmos Rewards at a 1:1 ratio. The Atmos cardholder rent benefit (3X Atmos Points)
  is a separate perk for rent only; mortgage earning comes from Bilt Points.
</when_to_use>

<when_not_to_use>
- Broader Rent Day questions that go beyond transfer bonuses (e.g. "what are my Rent
  Day offers?", dining/shopping bonuses, non-transfer perks) — use
  get_rent_day_offers_info instead. This tool only covers transfer partners and their
  live transfer ratios/bonuses.
</when_not_to_use>

<args>
- loyalty_type: Filter by partner type. Valid values:
    - "airline": Only return airline partners
    - "hotel": Only return hotel partners
    - None: Return all partners (default)
- transfer_amount: The number of Bilt points the user wants to transfer.
    Must be between 1,000 and 1,000,000 and in multiples of 1,000.
    When provided, the live ratio is probed at this amount and deeplinks include
    transferAmount and review=true query params so the user lands directly on the
    transfer review screen with the amount pre-filled. When omitted, the ratio is
    probed at a standard 1,000 points and deeplinks go to the partner landing page.
</args>

```json
{
  "type": "object",
  "properties": {
    "loyalty_type": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "transfer_amount": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_mortgage_loans

<summary>Retrieve existing and detected loans for Bilt direct mortgage payment (RPPS) on a unit.</summary>

<when_to_use>
- When the user wants to set up or make a direct mortgage payment, call this first
  to check if they already have a loan set up or if we detected a mortgage under their name.
- If claimedLoans is non-empty, the user can proceed directly to making a payment.
- If unclaimedLoans is non-empty, tell the user "Great news! We found a mortgage under your name"
  and present them with the servicer name and estimated payment amount. Let them select which
  mortgage they want to set up.
- If both are empty, the user's mortgage was not automatically detected. Offer alternative
  payment methods (Online payment portal or Check) instead — cardholders only; for
  non-cardholders no out-of-network mortgage payment method is available through Bilt.
- IMPORTANT: Never use the term "unclaimed loan" when talking to the user. Use friendly
  language like "we found a mortgage under your name" instead.
</when_to_use>

<when_not_to_use>
- For mortgage amounts or recent payments through the mortgage servicer's own (non-Bilt) payment portal: use
  get_payment_history_v3 and check completed portal payments on the selected unit.
- For rent payment questions (use rent payment tools instead)
- For general mortgage questions from in-network mortgage holders (handle via the in-network mortgage specialist — not this tool)
</when_not_to_use>

<args>
- unit_id: The UUID of the selected unit (from get_all_units).
</args>

```json
{
  "type": "object",
  "properties": {
    "unit_id": {
      "type": "string"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "unit_id"
  ],
  "additionalProperties": false
}
```

## get_mortgage_loan_info

<summary>Retrieves comprehensive mortgage information including loan details, amount due, recent payment history, and autopay status — all in a single call.</summary>

<when_to_use>
- When the user asks about their mortgage balance, loan balance, or interest rate
- When the user asks "How much do I owe?" or "What is my monthly payment?"
- When the user asks "When is my payment due?" or wants a payment breakdown
- When the user asks "When did I last pay my mortgage?" or "Did my payment go through?"
- When the user asks about past mortgage payments, payment history, or payment statuses
- When the user asks "Do I have autopay set up?" or "Is my mortgage on autopay?"
- When the user asks about their escrow balance, remaining loan term, or general loan details
- When the user asks about scheduled or pending mortgage payments
- When the user asks for their mortgage loan number or account number
- For ANY question about the user's specific mortgage account data
</when_to_use>

<when_not_to_use>
- When the user asks general questions about HOW to pay their mortgage through Bilt (use lookup_bilt_knowledge instead)
- When the user asks about payment options or setup instructions (use lookup_bilt_knowledge instead)
- When the user asks about points earning or payment fees (use lookup_bilt_knowledge instead)
- For rent payment questions (use rent payment tools instead)
- When the user does not have a mortgage (isMortgage is false)
- When the user wants to set up or cancel autopay (handle per your prompt's autopay guidance — not this tool)
</when_not_to_use>

<args>
- loan_id: UUID of the mortgage loan. Optional — if not provided, the tool attempts to resolve it from session state.
- payment_history_start_date: Optional ISO-8601 date (YYYY-MM-DD) to filter payment history. Defaults to 365 days ago if omitted.
- payment_history_end_date: Optional ISO-8601 date (YYYY-MM-DD) to filter payment history. Defaults to today if omitted.
</args>

```json
{
  "type": "object",
  "properties": {
    "loan_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "payment_history_start_date": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "payment_history_end_date": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_rpps_autopay

<summary>Retrieves RPPS (direct mortgage payment) autopay status and settings for the member's claimed loans.</summary>

<when_to_use>
- When a direct-mortgage user asks about their autopay status, settings, or details.
- When the user asks "is autopay set up for my mortgage?" or "what are my autopay details?"
- Before editing or cancelling direct mortgage autopay (to surface the current settings first).
- ALWAYS prefer this over get_mortgage_loan_info when the conversation is specifically about
  autopay — this tool returns the full autopay config, while get_mortgage_loan_info only
  exposes a trimmed summary.
</when_to_use>

<when_not_to_use>
- For rent autopay (use get_autopays).
</when_not_to_use>

<important>
- Only available for Bilt Card holders with a claimed loan.
- This tool is for out-of-network (direct-mortgage) RPPS autopay only — it does not
  surface lender-managed autopay.
</important>

<args>
- loan_id: The loan UUID from claimedLoans (from get_mortgage_loans). Optional — falls back to the session's active loan when omitted.
</args>

```json
{
  "type": "object",
  "properties": {
    "loan_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_active_invoices

Check for separate outstanding Bilt housing invoices, with amounts and due dates. Rent is not an invoice: an empty result does not mean rent is paid or the balance is $0. For the rent balance use get_rent_payment_options. Read-only: this server cannot pay rent or invoices, or turn on, change or cancel autopay. For those, tell the member to use the Bilt app. Never offer to set up a payment or autopay, or to help pick a method, amount or day.

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_all_units

<summary>Retrieves all units associated with the logged-in user.</summary>

<when_to_use>
- When you need a read-only list of all units a user has access to
- When a user asks about their home payment settings or how they pay
- When a user wants to see what ways to pay are set up for their rent or mortgage
- When a user asks about their rent/mortgage type setting
- When a user wants to set up their home
- When a user asks for the lease start or expiration date for their current or another unit
</when_to_use>

<when_not_to_use>
- If the user is not logged in
- If the user is about to take an action and you need them to confirm/select a unit (use confirm_unit_selection)
- To add, update, or delete ways to pay (use add_oon_home_setting or delete_oon_home_settings)
</when_not_to_use>

<important>
This tool is read-only. It must never add, update, or delete checkout settings.
</important>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_rent_payment_options

Use this for any question about what the member owes on rent: rent balance, amount due, charges and pending payments. Also returns monthly rent, lease dates, and the payment methods and autopay rules on file. Read-only: this server cannot pay rent or invoices, or turn on, change or cancel autopay. For those, tell the member to use the Bilt app. Never offer to set up a payment or autopay, or to help pick a method, amount or day.

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_payment_history_v3

<summary>Retrieves rent and mortgage payment history, including mortgage payments made in Bilt (in-network/direct) and through the mortgage servicer's own (non-Bilt) payment portal, with enhanced error details for failed payments.</summary>
<when_to_use>
- When user asks about their rent payment history
- For mortgage payment amounts, recent/last payments, or status, including payments made in Bilt (in-network/direct) and through the mortgage servicer's own (non-Bilt) payment portal: check payments on the selected unit
- When user asks "when was my last rent payment?"
- When user wants to see previous rent payments
- When user asks "did I pay rent this month?"
- When user asks about failed payments or payment status
- When investigating potential duplicate rent charges or rent-related billing disputes
- When user asks about flexible payments, payment plans, Flex, or Livble — check history for isFlexiblePayment entries
</when_to_use>
<when_not_to_use>
- For Bilt card transaction history (use wallet transactions instead)
- Do not confuse card autopay/statement payments with rent
- For payments other than rent or mortgage payments
- For mortgage why/direction questions (such as escrow changes or servicing decisions): for in-network (Bilt/UWM) mortgages, use generate_mortgage_assistant_link when available; otherwise, direct the member to UWM using in_network_mortgage knowledge contacts when its support guidance permits, or the Bilt app's Concierge. For out-of-network mortgages, direct the member to their own mortgage servicer. Do not invent contact details.
- If the user is not logged in
</when_not_to_use>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## get_autopays

Read the member's rent autopay status and settings (amount, day, payment method) and recent scheduled runs that did not go through. Read-only: this server cannot pay rent or invoices, or turn on, change or cancel autopay. For those, tell the member to use the Bilt app. Never offer to set up a payment or autopay, or to help pick a method, amount or day.

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## make_reservation

Book a real restaurant reservation for the member on the chosen platform (sevenrooms, open_table or resy). The first call books — there is no confirm step on this server; whether the member is asked first is decided by the AI client (Claude's per-tool approval setting, or Muse's approval prompt). Get the venue's merchant_catalog_id from omnisearch or get_restaurant_by_name, and the slot's type_id and booking_method from get_reservation_availability, first.

```json
{
  "type": "object",
  "properties": {
    "platform": {
      "type": "string"
    },
    "party_size": {
      "type": "integer"
    },
    "reservation_date": {
      "type": "string"
    },
    "reservation_time": {
      "type": "string"
    },
    "merchant_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "merchant_catalog_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "reservation_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "type_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "reservation_attribute": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "duration": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "table": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "first_name": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "last_name": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "phone": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "notes": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "platform",
    "party_size",
    "reservation_date",
    "reservation_time"
  ],
  "additionalProperties": false
}
```

## get_latest_reservations

<summary>Retrieve the user's dining reservations from the reservation service.</summary>

```json
{
  "type": "object",
  "properties": {
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## cancel_dining_reservation

Cancel one of the member's dining reservations. The first call cancels — there is no confirm step on this server; whether the member is asked first is decided by the AI client. Show the member the reservation (restaurant, date, time, party size) first, and take reservation_id from make_reservation or get_latest_reservations. If success is false, do not say the reservation was cancelled.

```json
{
  "type": "object",
  "properties": {
    "reservation_id": {
      "type": "string"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "reservation_id"
  ],
  "additionalProperties": false
}
```

## get_restaurant_by_name

Look up a restaurant by name to get its details, offers, and merchant_catalog_id. Optionally set location_name to the city or neighborhood to narrow the lookup. Use the merchant_catalog_id with get_reservation_availability and make_reservation.

```json
{
  "type": "object",
  "properties": {
    "name": {
      "type": "string"
    },
    "location_name": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    },
    "result_limit": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "default": 1
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "name"
  ],
  "additionalProperties": false
}
```

## get_reservation_availability

<summary>Check real-time table availability at a specific restaurant you already know the merchant_catalog_id for.</summary>

<important>Requires a merchant_catalog_id, from get_restaurant_by_name, a venue in this turn's discover_restaurants_with_availability results, or the id of an attached DINING MERCHANT entity. All are the same id; if you already have one, use it and do not look the venue up again.</important>

<when_to_use>
- User asks about availability at a specific restaurant.
- User wants to book a named restaurant.
- You already have a merchant_catalog_id and need availability.
</when_to_use>

<when_not_to_use>
- You do not have a merchant_catalog_id yet.
- User wants to discover restaurants with availability.
</when_not_to_use>

<workflow>
From a named venue:
1. get_restaurant_by_name("Carbone") -> get merchant_catalog_id
2. get_reservation_availability(merchant_catalog_id, start_time, end_time, party_size)
3. make_reservation(...) if user confirms

From discovery (the user picked one of the venues you just showed):
1. take merchant_catalog_id from that venue in the discovery results
2. get_reservation_availability(merchant_catalog_id, start_time, end_time, party_size)
3. make_reservation(...) if user confirms
</workflow>

<args>
- start_time: Start time in LocalDateTime format without timezone (e.g., "2025-01-15T18:00:00"). MUST be in the future. Use the user's current timezone if the restaurant is in the same region, city, area, or coast. Use the restaurant's local timezone if it is in a different region (e.g., user in NYC checking a restaurant in LA should use Pacific Time).
- end_time: End time in LocalDateTime format without timezone (e.g., "2025-01-15T21:00:00"). MUST be in the future. Follow the same timezone rules as start_time. IMPORTANT: The availability window (end_time minus start_time) must not exceed 720 minutes (12 hours). If the user requests a wider window, use a 12-hour window starting from start_time. For example, for "all day" use start_time at 10:00 and end_time at 22:00.
- party_size: Number of guests. Default to 2 if not specified.
- merchant_catalog_id: The merchant's catalog ID, from a get_restaurant_by_name result, a venue in discover_restaurants_with_availability results, or an attached DINING MERCHANT entity's id.
</args>

```json
{
  "type": "object",
  "properties": {
    "start_time": {
      "type": "string"
    },
    "end_time": {
      "type": "string"
    },
    "party_size": {
      "type": "integer"
    },
    "merchant_catalog_id": {
      "type": "string"
    },
    "status_messages": {
      "anyOf": [
        {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "required": [
    "start_time",
    "end_time",
    "party_size",
    "merchant_catalog_id"
  ],
  "additionalProperties": false
}
```

## get_offers

<summary>Look up the member's cardholder offers and Rent Day offers and links.</summary>

<when_to_use>
Use for current Bilt offers, perks, cardholder benefits, Rent Day promotions,
or Rent Free links. Select sections when only one area is relevant.
</when_to_use>

<args>
sections: Areas to look up: cardholder and rent_day. Omit or pass an empty
list to retrieve both.
</args>

```json
{
  "type": "object",
  "properties": {
    "sections": {
      "anyOf": [
        {
          "items": {
            "enum": [
              "cardholder",
              "rent_day"
            ],
            "type": "string"
          },
          "type": "array"
        },
        {
          "type": "null"
        }
      ],
      "default": null
    }
  },
  "additionalProperties": false
}
```

## list_my_leases

List the leases on the member's Bilt account (lease id, property and unit). Lease-scoped tools pick the only lease automatically; with several leases they return LEASE_SELECTION_REQUIRED together with this list.

```json
{
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```


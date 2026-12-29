// The park's database, as steps applied in order and recorded in
// `schema_steps`. A step that has been released is never edited: a change is
// a new step at the end. A step is SQL, or `run`, given the transaction's
// query, for a change worked out in code.
import {
  FLOOR_MOVE_STAGE_1B,
  FLOOR_MOVE_VISITOR_CENTRE,
  floorMove,
  moveStoredFloors,
} from "./floor-move.js";
import { moveStoredOffices } from "./offices-move.js";
import { moveStoredBuyingOffice } from "./buying-office-move.js";

export const STEPS = Object.freeze([
  {
    name: "first tables",
    sql: `
      -- Visitors' accounts, and changes to the park's own. A removed account
      -- keeps its name, so nobody else can take it.
      create table accounts (
        username text primary key,
        salt text,
        hash text,
        grants integer[] not null default '{}',
        package text,
        addons text[],
        made timestamptz,
        -- Until when every floor is free, for a visitor who signed up.
        free_until timestamptz,
        removed boolean not null default false,
        check (removed or (salt is not null and hash ~ '^[0-9a-f]{64}$'))
      );
      -- Who is signed in. Only a digest of the cookie's token is kept.
      create table sessions (
        digest text primary key,
        username text not null,
        visit uuid not null,
        started timestamptz not null,
        ends timestamptz not null
      );
      create table payment_requests (
        id text primary key,
        username text not null,
        plan text not null,
        floor integer,
        campus integer,
        mode text not null,
        transaction text not null,
        coupon text,
        list_price numeric(14, 2) not null,
        price numeric(14, 2) not null,
        currency char(3) not null,
        months integer not null,
        state text not null check (state in ('pending', 'verified', 'rejected')),
        asked timestamptz not null,
        decided timestamptz,
        until timestamptz,
        -- One transfer pays for one request.
        unique (mode, transaction)
      );
      create index on payment_requests (username);
      create table coupons (code text primary key, terms jsonb not null);
      create table park_settings (name text primary key, value text not null);
      -- What visitors said to one another, and whom they reported.
      create table visitor_messages (
        n bigint generated always as identity primary key,
        id text not null,
        sender text not null,
        recipient text,
        kind text not null,
        channel text not null,
        body text not null,
        at timestamptz not null
      );
      create index on visitor_messages (at);
      create table visitor_reports (
        n bigint generated always as identity primary key,
        sender text not null,
        about text not null,
        body text not null,
        at timestamptz not null
      );
      -- What each visitor did, and what the administrator changed.
      create table activity (
        n bigint generated always as identity primary key,
        at timestamptz not null,
        username text not null,
        visit uuid,
        kind text not null,
        campus integer,
        floor integer,
        detail text not null default '',
        seconds integer
      );
      create index on activity (lower(username), n);
      create index on activity (at);
      create index on activity (visit);`,
  },
  {
    name: "who a visitor is",
    sql: `
      -- Asked for when an account is made; accounts made before have none.
      alter table accounts
        add column name text,
        add column email text,
        add column phone text;`,
  },
  {
    // Sections that share a shed, and despatch inside its godown, renumbered
    // the floors (requests 202 and 211): each stored floor goes to the floor
    // that holds its register section now.
    name: "floors follow their sections",
    run: moveStoredFloors,
  },
  {
    name: "where each visitor last stood",
    sql: `
      -- One row a visitor, replaced as they move (request 219).
      create table visitor_places (
        username text primary key,
        campus integer not null,
        x real not null,
        z real not null,
        yaw real not null,
        at timestamptz not null
      );`,
  },
  {
    // The buying office became one floor and floor guards moved to posts.
    name: "shared office floor and guard posts",
    run: (query) => moveStoredFloors(query, floorMove(FLOOR_MOVE_STAGE_1B)),
  },
  {
    // The four visitor centre floors share one building (request 247).
    name: "shared visitor centre floor",
    run: (query) =>
      moveStoredFloors(query, floorMove(FLOOR_MOVE_VISITOR_CENTRE)),
  },
  {
    name: "visitor centre, buying office and teaching block share Offices",
    run: moveStoredOffices,
  },
  {
    name: "separate buying office and sample room floors",
    run: moveStoredBuyingOffice,
  },
  {
    name: "feedback inbox and wiki object library posts",
    sql: `
      create table feedback_entries (
        id text primary key,
        source text not null check (source in ('website', 'app', 'library')),
        username text,
        name text not null default '',
        email text not null default '',
        category text not null default 'general',
        message text not null,
        context jsonb not null default '{}'::jsonb,
        image_data text,
        screenshot_data text,
        state text not null default 'open' check (state in ('open', 'reviewed', 'resolved')),
        note text not null default '',
        at timestamptz not null
      );
      create index on feedback_entries (state, at desc);
      create table wiki_posts (
        id text primary key,
        entity_type text not null check (entity_type in ('cluster', 'building', 'floor', 'object')),
        entity_id text not null,
        kind text not null check (kind in ('discussion', 'suggestion', 'edit', 'feedback', 'media')),
        author text not null,
        title text not null default '',
        body text not null,
        media_data text,
        media_caption text not null default '',
        proposed_changes jsonb,
        status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
        moderator_note text not null default '',
        at timestamptz not null
      );
      create index on wiki_posts (entity_type, entity_id, status, at desc);`,
  },
]);

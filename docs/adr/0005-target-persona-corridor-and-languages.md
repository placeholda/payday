# ADR 0005: Target Persona, Corridor, and Language Scope

## Status

Accepted

## Context

A generic, unbounded multi-currency or multi-country application creates ambiguity in copywriting, voice prompts, and demo flow. Emerging markets represent the strongest consumer thesis for stablecoin payroll. The Philippines is a premier global hub for remote freelancers receiving cross-border payments with high local crypto adoption.

## Decision

1. Standardize on the target persona: **Maria Santos**, a freelance UI/UX designer based in Manila, Philippines.
2. Standardize on the payment corridor: **US Employer / Client paying $400 USDC $\rightarrow$ Maria in the Philippines**.
3. Restrict multilingual voice and UI localization strictly to **English** and **Tagalog (Filipino)**.
4. Align the 70% cash-out tier to local Philippine payment destinations (GCash / Maya / local bank transfer) simulated via Pollar rails.

## Consequences

- **Positive**: Sharpens the demo narrative to a concrete, authentic user story; leverages ElevenLabs' native Tagalog voice model for an impactful multilingual demo; provides immediate context for Pollar's local payment rails.
- **Negative**: Explicitly defers localization for Latin America (Spanish/Portuguese) or Africa to future roadmap releases.

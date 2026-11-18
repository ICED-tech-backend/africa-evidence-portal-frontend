# Outstanding product decisions (need team confirmation)

Each item notes the prototype assumption used in the Alpha, so it can be changed in configuration or code.

1. **Meaning of the 70% review threshold.** *Assumption:* the share of records routed to full independent review, with the rest getting a single review plus QC sampling. Alpha default is 100% (two reviews for every record). Alternatives: agreement rate, field coverage, or a threshold for relaxing review over time.
2. **Agreement rule.** *Assumption:* reviewers must match exactly on all mandatory fields and on eligibility. Should partial agreement (e.g. parent/child taxonomy terms) count?
3. **Non-mandatory field differences** (title, authors, year). *Assumption:* Reviewer A's value is kept and the difference is logged as non-blocking. Alternatives: curator tidy-up, or escalation.
4. **Escalation path.** *Assumption:* straight to an adjudicator. Is a third independent reviewer wanted first?
5. **Adjudicator independence.** *Assumption:* adjudicators can't resolve records they reviewed (configurable).
6. **Who may correct AI metadata before review** (curators? managers?), and whether reviewers see the raw AI value or the curator-corrected value. *Assumption:* reviewers see the curator-corrected value and are told it was corrected.
7. **Publication rule.** *Assumption:* verified records publish automatically to evidence users; excluded ones never do. Should there be a manager sign-off or an embargo?
8. **SME role.** *Assumption:* SMEs advise through notes only and don't decide. Should SMEs also be able to act as reviewers within their domain?
9. **Taxonomy.** The final categories, terms, hierarchy, governance process, versioning policy, and whether records are re-classified when the taxonomy changes. The draft in the app is illustrative only.
10. **File formats.** Which of images, Excel, CSV and SPSS are in scope, and what "processing" means for datasets.
11. **Legal.** Terms and conditions, upload declaration, data-use notice, copyright position, and the access tiers (internal / metadata-only / open). Public uploads stay off until these are approved.
12. **Transferability.** The dimensions, the scoring approach, the data sources for target contexts, and how results are presented (signal vs score). Effect-size extraction is needed for that dimension.
13. **Evidence assistant.** Scope, model choice, citation and hallucination safeguards, and whether it is offered to public users.
14. **Visual identity.** The provisional blue is kept and tokenised. Confirm the brand palette and logo.
15. **Demo personas.** The demo accounts use fictional names. Confirm whether stakeholder-specific demo accounts are wanted.
16. **Evaluation and research.** The metrics to collect, consent for usability logging, and ethics approval for the planned papers.
17. **Languages.** English only in the Alpha. Should French and Portuguese be in scope for Beta?

# Jar v3 on Android

The mix comes first, with suggested company chips, an eligible ticker search and the full scrollable list. Existing weights remain editable. After the mix reaches 100%, the user sets the amount and day and saves explicitly.

On the T1 dev client, the picker scrolled, Tesla search exposed a selectable company row, and the schedule accepted a decimal amount. A $5.25 weekly plan for Apple and Tesla on Wednesday saved locally with reminders off. The saved screen showed the next manual review and the 90% and 10% targets. This used the Fake Wallet account and its existing simulated holding. It made no new purchase or reminder.

[Mix](v3-mix.png), [Picker search](v3-search.png), [Schedule](v3-schedule.png), [Saved plan](v3-saved-plan.png)

The Jar total and next save lead the screen. The chips use labels and a check, the mix bars carry text, and amounts use Geist tabular figures. Primary actions and chips use the shared press timings and honor Reduce Motion. There are no new dependencies in this pass.

All 337 Vitest tests in 25 files passed. Mobile and proxy typechecks, Expo lint, changed mobile file formatting and the diff check passed.

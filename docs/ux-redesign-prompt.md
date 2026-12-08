# selecta: product experience and information architecture redesign

this project grows [W26](plan.md#w26), redesign the page: how it looks and how it is laid out. W26 stays the ticket for the foundational redesign (section 16), in the `W` lane, the page's lane. the work beyond it is proposed as new tickets, each in the lane that already owns its work: `W` for the page, `SET` for setcraft, `S` for the state root, `X` for the exports, `L` for rekordbox's writers. no new lane is introduced.

## 01. context

selecta is evolving from a collection of independent music library commands into a comprehensive, local-first music library management and dj preparation workspace.

the current web interface exposes individual commands through a flat navigation structure and a homepage consisting of equally weighted tool cards. while this works for the current number of features, the introduction of new capabilities will make navigation, feature discovery and the overall user experience increasingly difficult.

users should be able to navigate selecta based on what they want to accomplish, rather than needing to understand which underlying command implements the functionality they need.

this project should establish a scalable product structure, navigation model, visual language and interaction architecture that accommodate both existing and planned functionality.

## 02. objectives

- transition from command-oriented navigation to intention-oriented navigation.
- group existing and upcoming features into coherent functional domains.
- make the application approachable to new users without reducing its efficiency for experienced users.
- establish clear boundaries between functional domains.
- introduce consistent navigation, page structures and interaction patterns.
- reduce unnecessary repetition of user inputs and library imports where technically feasible.
- enable individual tools to participate in larger, guided workflows.
- establish a scalable foundation for future features.
- preserve selecta's technical, independent and privacy-conscious identity.
- maintain functional compatibility with existing commands, interfaces and supported environments.

## 03. preliminary investigation

before finalizing the design or beginning implementation:

- inspect the current selecta repository, documentation, architecture and web implementation.
- review the existing commands, capabilities, interfaces and their dependencies.
- review all relevant open issues, planned features, proposals and architectural decisions across the ecosystem.
- identify functionality shared between existing and upcoming features.
- identify discrepancies between the current implementation and documented intentions.
- identify technical restrictions imposed by browser execution, filesystem access, memory, audio processing and external integrations.
- determine which proposed changes are purely presentational and which require architectural changes.
- identify dependencies, conflicts and opportunities for consolidation with existing open issues.

the following sections represent a proposed product direction, not an already finalized implementation specification.

validate the proposals against the actual state and direction of selecta. where multiple reasonable alternatives exist, document them and their consequences rather than silently making significant product or architectural decisions.

## 04. product information architecture

### 04.01. functional domains

organize selecta around the following proposed functional domains.

#### library

purpose: understand, organize, maintain and improve a music collection.

potential functionality:

- library cataloging.
- duplicate detection.
- audio quality analysis.
- metadata inspection and management.
- tag architecture and management.
- audio format conversion.
- library validation.
- consolidated library health assessment.

the fundamental question answered by this domain is:

> what music do i have, and how can i improve my collection?

#### curation

purpose: explore, classify, select and organize music into meaningful collections.

potential functionality:

- playlist creation and management.
- intelligent playlist creation.
- rule-based and automated curation.
- spotify playlist integration.
- playlist comparison and reconciliation.
- track discovery and rediscovery.
- track similarity and recommendations.
- creation of track pools.
- musical classification.

the fundamental question answered by this domain is:

> which tracks belong together?

#### setcraft, within curation

setcraft is part of curation, not a domain of its own (settled 2026-12-09, W26): curation decides which tracks belong together, and setcraft, its section for sets, puts them in order.

purpose: compose, sequence, validate and document dj sets.

potential functionality:

- set creation and management.
- set import and export.
- track selection and sequencing.
- set duration management.
- time slots and performance phases.
- harmonic compatibility analysis.
- tempo transition analysis.
- transition warnings.
- set documentation.
- performance preparation.

the fundamental question answered by this domain is:

> in what order should i play my music?

setcraft keeps its name as curation's section for sets.

#### interoperability

purpose: facilitate compatibility and movement between music library and dj ecosystems.

potential functionality:

- rekordbox library inspection.
- dj usb inspection.
- beat grid and phrase analysis.
- rekordbox and serato interoperability.
- cross-platform usb synchronization.
- library migration.
- playlist format translation.
- compatibility validation.
- import and export between supported ecosystems.

the fundamental question answered by this domain is:

> where and how can i use my music?

#### insights

purpose: understand the characteristics, relationships and patterns within a music collection.

potential functionality:

- library statistics.
- genre distribution.
- harmonic distribution.
- tempo distribution.
- musical cartography.
- collection composition.
- listening or playing patterns, where sufficient data is available.
- relationships between tracks, artists, genres and other musical characteristics.

the fundamental question answered by this domain is:

> what can i learn from my music collection?

### 04.02. domain boundaries

establish clear distinctions between the domains:

| domain | responsibility |
|---|---|
| library | understanding and maintaining the collection |
| curation | selecting and organizing tracks, and in setcraft, sequencing them for performance |
| interoperability | transferring and adapting music between ecosystems |
| insights | extracting knowledge from music and its associated data |

features may participate in workflows across multiple domains, but each feature should have a clearly identifiable primary domain.

avoid duplicating feature implementations simply because their functionality is relevant to multiple domains.

use contextual links, shared capabilities and cross-domain workflows where appropriate.

review whether the proposed domains should remain separate as selecta evolves, particularly where curation, library management and insights overlap.

## 05. application navigation

### 05.01. primary navigation

replace the current flat command-oriented sidebar with hierarchical navigation organized around functional domains.

proposed structure:

```text
selecta
│
├── overview
│
├── library
│   ├── overview
│   ├── catalog
│   ├── health check
│   ├── duplicates
│   ├── audio quality
│   ├── metadata & tags
│   └── audio conversion
│
├── curation
│   ├── overview
│   ├── playlists
│   ├── intelligent playlists
│   ├── spotify playlists
│   ├── playlist comparison
│   ├── rediscover
│   └── setcraft
│       ├── my sets
│       ├── create a set
│       └── import a set
│
├── interoperability
│   ├── overview
│   ├── rekordbox
│   ├── usb analysis
│   ├── usb synchronization
│   └── library migration
│
├── insights
│   ├── overview
│   ├── library statistics
│   └── musical cartography
│
├── workspace
│   ├── activity
│   └── reports
│
└── resources
    ├── all tools
    ├── guide
    └── settings
        └── integrations
```

this hierarchy is illustrative and should be reconciled with existing and planned functionality.

### 05.02. navigation behavior

- functional domains should be expandable and collapsible.
- the active domain and active page should be visually identifiable.
- only the active domain should expand by default.
- individual tools should remain directly accessible.
- navigation should remain compact as functionality grows.
- support contextual navigation between related features.
- support breadcrumbs where they improve orientation.
- preserve browser navigation behavior, including back and forward navigation.
- support direct links to individual tools and relevant domain pages.
- preserve existing routes where reasonable or introduce appropriate compatibility mechanisms.
- consider responsive navigation for smaller screens.

### 05.03. command discovery

introduce a searchable command palette accessible through a keyboard shortcut such as `ctrl + k` or its platform equivalent.

the command palette should potentially support:

- individual tools.
- functional domains.
- guided workflows.
- application navigation.
- relevant session actions.
- documentation and help.

search should consider user-facing terminology, underlying command names, descriptions and relevant synonyms.

the command palette should complement the primary navigation, not replace it.

### 05.04. all tools

retain a centralized directory of individual tools.

this directory should provide an efficient entry point for experienced users who already know which functionality they need.

consider search, functional grouping and concise descriptions without introducing unnecessary filtering complexity.

## 06. homepage redesign

redesign the homepage as an intention-oriented entry point rather than a flat inventory of commands.

the homepage should consist of the following conceptual sections.

### 06.01. product identity

retain selecta's existing identity and introductory statement:

> a selecta picks the records. music is political and a form of resistance.

retain the relationship with eigenomar.com.

avoid allowing lengthy technical explanations to dominate the primary interface.

### 06.02. session context

provide a compact representation of the current session.

when no library is available, expose appropriate starting points, such as:

- open a music folder.
- open a rekordbox library.
- open a dj usb.
- open another supported library source.

when a library is available, display relevant information, such as:

- library name.
- source type.
- number of indexed tracks.
- available capabilities.
- analysis status.
- missing permissions or data.
- actions to change or disconnect the source.

only display information that is genuinely available.

loading a library should not be mandatory for tools that do not require one.

### 06.03. primary user intentions

provide prominent entry points based on user objectives.

proposed entry points:

| user intention | destination |
|---|---|
| manage my library | library |
| curate music | curation |
| build a dj set | curation, setcraft |
| prepare a dj usb | interoperability |
| explore my music | insights |

each entry point should communicate what the user can accomplish, rather than simply repeating a domain name.

### 06.04. contextual actions

consider exposing relevant actions based on the current session.

for example:

- continue building a set.
- inspect the loaded library.
- review duplicate detection results.
- resume an incomplete workflow, if supported.
- inspect a connected usb.
- review recently generated reports.

avoid displaying irrelevant, misleading or unavailable actions.

### 06.05. recent activity and reports

retain visibility into recent jobs and generated reports.

provide concise empty states when no activity or reports exist.

the homepage should not become an unnecessarily dense analytics dashboard.

## 07. domain landing pages

each functional domain should have a consistent landing page structure.

the proposed structure is:

1. domain title and purpose.
2. relevant session or source context.
3. primary actions and recommended workflows.
4. individual tools.
5. recent domain-specific activity and results, where useful.
6. contextual documentation.

for example, the library landing page could provide:

- an overview of the loaded collection.
- a consolidated library health check workflow.
- cataloging.
- duplicate detection.
- audio quality inspection.
- metadata and tag management.
- audio conversion.

the content should adapt to the available data and capabilities.

avoid displaying fabricated statistics, placeholder charts or empty dashboard components merely for visual consistency.

## 08. shared session context

investigate and establish a shared session context that allows applicable tools to reuse previously loaded information.

### 08.01. potential shared information

- library source information.
- normalized track index.
- track identifiers.
- file references and permissions.
- audio metadata.
- playlists.
- tags.
- available analysis results.
- generated reports.
- active sets.
- active jobs.
- capability and compatibility information.

### 08.02. supported sources

consider the existing and planned supported sources, including:

- local music folders.
- rekordbox libraries.
- rekordbox exports.
- dj usb drives.
- serato libraries.
- spotify playlists.
- exported library files.

different sources provide different information and capabilities.

do not assume that every source can provide audio access, metadata modification, beat grids or complete playlist information.

### 08.03. architectural considerations

investigate:

- normalized and source-specific data models.
- track identity and matching.
- provenance of imported and derived information.
- handling multiple sources within a session.
- distinguishing source-of-truth data from derived data.
- source-specific capabilities and limitations.
- filesystem permissions and their lifecycle.
- stale data detection.
- invalidation and refresh mechanisms.
- memory management for large libraries.
- lazy loading and incremental processing.
- sharing analysis results without unnecessary recomputation.
- interoperability between web and existing command implementations.
- cancellation and cleanup of long-running operations.

the proposed shared session context should not unnecessarily force all functionality into a single universal library model.

preserve source-specific information when normalization would otherwise cause information loss.

### 08.04. lifecycle and privacy

preserve selecta's local-first and session-only principles.

- music files should remain under the user's control.
- files should not be uploaded to a remote service.
- session data should remain local and ephemeral according to existing privacy guarantees.
- external integrations should be explicit and limited to their intended functionality.
- additional filesystem access should be requested only when necessary.
- source files should not be modified implicitly.
- persistent storage, accounts, databases or backend services should not be introduced as an incidental consequence of this redesign.

two approved tickets already add persistence. the redesign builds on them rather than counting them as conflicts:

- [S5](plan.md#s5), the state root, a per-user folder on disk holding the saved spotify login, whose location decision D1 settled.
- [W25](plan.md#w25), a snapshot of the page's work that the user saves and opens again.

[W30](plan.md#w30) and [W31](plan.md#w31) shape how reports are kept within a session and opened again, and section 10.02 follows them.

any other change to these guarantees requires a separate explicit decision.

## 09. guided workflows

introduce guided workflows as a complementary abstraction over individual tools.

a tool performs a specific operation.

a workflow coordinates one or more operations towards a user objective.

### 09.01. library health check

potential sequence:

1. select or reuse a library source.
2. catalog the available music.
3. detect duplicates.
4. inspect audio quality.
5. identify missing or inconsistent metadata.
6. consolidate findings.
7. present actionable recommendations.
8. generate a consolidated report.

### 09.02. prepare for a gig

potential sequence:

1. load or reuse a library.
2. create or select a track pool.
3. create or import a set.
4. compose and sequence tracks.
5. inspect duration, harmonic compatibility and tempo transitions.
6. resolve or acknowledge warnings.
7. export the set.
8. optionally validate a destination usb.

### 09.03. prepare a cross-platform usb

potential sequence:

1. select an existing rekordbox usb.
2. inspect the filesystem and existing library structures.
3. determine compatibility with the destination dj ecosystem.
4. identify the required synchronization operations.
5. preview the proposed changes.
6. obtain explicit user confirmation.
7. execute supported synchronization operations.
8. validate the resulting libraries.
9. generate a synchronization report.

no ticket covers cross-platform usb synchronization yet. treat this workflow as a candidate: propose the ticket it would need, and its relationship to the export tickets X11 (traktor) and X2 (serato) and to the `L` lane's rekordbox writer tickets, rather than assuming the work already exists.

### 09.04. additional workflow candidates

investigate workflows such as:

- organize a newly acquired music collection.
- rediscover forgotten music.
- create intelligent playlists.
- reconcile a spotify playlist with a local collection.
- prepare music for another dj ecosystem.
- standardize metadata and tags.
- identify low-quality audio requiring replacement.

these are candidates for investigation, not mandatory additions to the current implementation scope.

### 09.05. workflow design principles

- reuse existing tool implementations wherever possible.
- support optional and conditional steps.
- distinguish automated steps from decisions requiring user input.
- provide meaningful progress information.
- support cancellation where technically feasible.
- preserve intermediate results where appropriate within the session.
- allow individual steps to be revisited or repeated.
- provide understandable failure states and recovery options.
- expose warnings before destructive operations.
- avoid introducing an unnecessarily complex workflow orchestration system.

users should remain able to execute individual tools without participating in a guided workflow.

## 10. workspace functionality

### 10.01. activity

evolve the existing jobs interface into a consistent activity view.

consider support for:

- queued, running, completed, failed and cancelled operations.
- operation descriptions.
- associated tools or workflows.
- associated library sources.
- progress and execution duration.
- relevant warnings and errors.
- navigation to generated results.
- cancellation where supported.

distinguish the execution state of an operation from the outcome of its analysis.

### 10.02. reports

establish a consistent interface for generated reports.

reports should expose relevant information such as:

- report type.
- originating tool or workflow.
- source information.
- generation time.
- findings.
- warnings.
- applicable limitations.
- available export formats.

avoid introducing permanent report storage unless explicitly approved.

### 10.03. settings and integrations

consolidate configuration and integration-related functionality.

potential sections:

- spotify integration.
- source configuration.
- tool defaults.
- accessibility and appearance preferences.
- privacy information.
- application information.

only introduce settings when there is a demonstrated need for them.

## 11. visual and interaction design

### 11.01. visual identity

preserve and refine the existing visual identity:

- light and dark colour schemes, following the system's setting, light by default, with dark charcoal backgrounds in the dark scheme. both schemes stay supported.
- understated surface differentiation.
- subtle borders.
- restrained purple accents.
- lowercase interface terminology (settled 2026-12-09, W26): the page's own text, by the one rule in `styles.css` that does it today, while what selecta read from a source, errors and progress keep their case.
- monospace typography where it serves a technical purpose.
- clean, functional layouts.
- minimal decoration.
- recognizable selecta branding.

avoid redesigning selecta into a generic commercial saas dashboard.

the interface should feel like a professional, independent music utility.

### 11.02. visual hierarchy

establish consistent differentiation between:

- application navigation.
- domain navigation.
- page titles.
- primary user intentions.
- workflows.
- individual tools.
- secondary actions.
- contextual information.
- warnings and errors.
- analysis results.

not every feature or action should receive equal visual prominence.

### 11.03. reusable components

identify and establish reusable interface components and patterns for:

- application shell.
- expandable sidebar groups.
- breadcrumbs.
- domain landing pages.
- intention cards.
- tool cards.
- workflow cards.
- source selectors.
- session context.
- track tables.
- filters.
- search.
- progress indicators.
- status indicators.
- warnings.
- confirmation dialogs.
- empty states.
- loading states.
- error states.
- reports.
- contextual help.
- keyboard shortcuts.

reuse existing components where appropriate.

avoid premature abstraction or unnecessary replacement of existing frontend technologies.

### 11.04. typography and accessibility

review the existing typography, readability and accessibility.

consider:

- sufficient text contrast.
- readable secondary text.
- consistent font sizes and weights.
- keyboard navigation.
- visible focus indicators.
- semantic interface structure.
- screen reader compatibility.
- accessible interactive controls.
- responsive layouts.
- reduced-motion preferences.
- accessibility of dense track tables and analysis results.

lowercase styling should not interfere with the correct representation of track metadata, file names, identifiers or other source information.

### 11.05. progressive disclosure

expose essential information and primary actions first.

provide advanced options when they become relevant or when explicitly requested.

avoid overwhelming new users while maintaining access to advanced functionality.

### 11.06. local-first communication

replace repetitive privacy explanations with concise, contextual indicators.

consider a persistent indicator such as:

> local by design.

provide an accessible explanation of:

- what information remains in the browser.
- what information is stored and for how long.
- which external connections are permitted.
- when additional permissions are required.
- what happens when the page is reloaded or closed.

privacy communication must accurately reflect the actual implementation.

## 12. existing functionality migration

reorganize the existing commands without unnecessarily changing their underlying implementations or public interfaces.

the preliminary mapping is:

| existing functionality | proposed domain or location | proposed interface name |
|---|---|---|
| catalog | library | catalog |
| duplicates | library | duplicate finder |
| quality | library | audio quality |
| rekordbox | interoperability | rekordbox library |
| analyze | interoperability | usb analysis |
| playlist-diff | curation | playlist comparison |
| playlist-export | curation | spotify playlists |
| library | shared functionality | import library |
| sets | curation, setcraft | my sets |
| jobs | workspace | activity |
| reports | workspace | reports |
| guide | resources | guide |
| spotify setup | settings / integrations | spotify |

review this mapping against the actual functionality of each command.

distinguish between:

- implementation identifiers.
- cli command names.
- internal capabilities.
- user-facing feature names.
- web routes.
- workflow names.

these do not necessarily need to be identical.

preserve backwards compatibility where applicable and document any intentional incompatibilities.

## 13. future feature integration

establish a consistent process for integrating new features into selecta.

each new feature should identify:

- its primary functional domain.
- the user objective it supports.
- whether it is an individual tool, workflow, shared capability or insight.
- its required source information.
- its permissions and capabilities.
- its inputs and outputs.
- its relationship with other features.
- whether it participates in existing workflows.
- its navigation entry points.
- its reporting requirements.
- its privacy and data modification implications.

review all currently planned features against this structure.

avoid introducing duplicate initiatives where existing issues already cover the proposed functionality.

planned or incomplete features should not appear as fully functional tools in the production interface.

## 14. design principles

the following principles should guide product and implementation decisions.

| principle | interpretation |
|---|---|
| task-first | users begin with intentions rather than commands |
| local-first | music and associated data remain under the user's control |
| progressive disclosure | complexity becomes visible when relevant |
| composability | capabilities can participate in larger workflows |
| transparency | analysis, decisions and modifications are explainable |
| non-destructive by default | inspect and preview before modifying |
| expert-friendly | experienced users retain direct access to tools |
| ecosystem-agnostic | avoid unnecessary dependency on a single dj platform |
| consistency | similar operations follow similar interaction patterns |
| capability-aware | expose functionality according to available data and permissions |
| extensibility | new capabilities integrate without restructuring the entire application |
| simplicity | introduce abstractions only when they solve demonstrated problems |

## 15. project planning and decomposition

treat this initiative as a coordinated project rather than a single implementation issue.

investigate the following preliminary workstreams:

### 15.01. product structure and design

- existing functionality inventory.
- upcoming functionality inventory.
- functional domain definition.
- feature classification.
- navigation architecture.
- user journeys.
- terminology standardization.
- interaction patterns.
- visual design direction.

### 15.02. application shell and navigation

- hierarchical sidebar.
- application routing.
- breadcrumbs.
- responsive navigation.
- command palette.
- all-tools directory.

### 15.03. landing pages

- homepage redesign.
- session context representation.
- reusable domain landing page structure.
- individual domain landing pages.
- contextual actions.
- empty and unavailable states.

### 15.04. shared capabilities and session architecture

- shared session context investigation.
- library source abstraction.
- track identity.
- capability representation.
- shared metadata and analysis.
- source and permission lifecycle.
- resource and memory management.

### 15.05. guided workflows

- workflow interaction model.
- workflow composition architecture.
- integration with existing tools.
- progress and cancellation.
- workflow reporting.
- initial workflow implementations.

### 15.06. workspace

- activity view.
- report interface.
- settings and integrations.
- contextual help.

### 15.07. functionality migration

- integration of existing tools into the new structure.
- route compatibility.
- migration of documentation.
- integration of upcoming features.
- removal of obsolete or redundant interface structures.

### 15.08. verification and validation

- functional regression testing.
- navigation and routing testing.
- accessibility testing.
- responsive layout testing.
- session lifecycle testing.
- capability and permission testing.
- privacy verification.
- performance evaluation.
- workflow integration testing.
- usability validation.

the workstreams are candidates for decomposition and should not automatically translate into one issue per bullet.

determine appropriate implementation boundaries, dependencies and sequencing based on the actual architecture.

## 16. scope management

distinguish between the foundational redesign and subsequent product development.

the foundational redesign should prioritize:

- information architecture.
- navigation hierarchy.
- homepage.
- domain landing pages.
- reusable interaction patterns.
- migration of existing functionality.

architectural changes such as shared session context and guided workflows should be separately evaluated and decomposed according to their complexity and dependencies.

the redesign must not become an implicit requirement to implement every planned feature.

new functionality should be integrated through its corresponding existing or newly approved initiative.

establish incremental delivery boundaries that leave selecta functional throughout implementation.

where the redesigned structure affects open implementation issues, update their requirements and dependencies so that new work follows the agreed product architecture.

do not require a separate pilot adoption phase for finalized decisions.

## 17. non-goals

unless separately proposed and approved, this project should not:

- replace the existing frontend technology stack.
- introduce a remote backend.
- introduce user accounts.
- introduce subscription or monetization mechanisms.
- introduce permanent storage of users' music or libraries.
- change the meaning of existing cli commands.
- rewrite functioning audio processing implementations solely for UI purposes.
- implement every planned feature as part of the redesign.
- introduce artificial intelligence merely for the sake of adding it.
- introduce destructive library modifications without explicit safeguards.
- remove direct access to individual tools.
- compromise existing privacy guarantees.

the redesign also keeps W26's constraints:

- no new dependency. the page has react alone: no router, command palette or component library. the hierarchical navigation, routing and command palette are built with what the page already has.
- no font or file from another origin, so the browser build's content security policy stays closed.
- `selecta web` and the browser build stay alike: every kind of page follows the design in both.
- every page works by keyboard alone, at a phone's width without sideways scrolling, and in light and dark.
- the eigenomar tab icon stays, as shared decision SD5 requires.
- a route that moves keeps its old address working.
- each how-to in the guide that names a label, a button or a sidebar entry the redesign changes is updated in the same change.

## 18. open decisions

identify decisions requiring product or architectural approval.

potential decision areas include:

- final functional domain names and boundaries.
- whether insights should be an independent domain.
- the distinction between tools, workflows and shared capabilities.
- single-source versus multi-source session management.
- normalized track identity.
- source-of-truth management.
- shared session architecture.
- workflow composition and execution.
- routing and backwards compatibility.
- session state and persistence boundaries.
- read-only versus modifying capabilities.
- activity and reporting architecture.
- responsive design requirements.
- the relationship between web and cli functionality.
- the appropriate implementation sequence.

three are already settled, on 2026-12-09, and recorded in W26, so a run builds on them rather than reopening them: the navigation is grouped by what the user wants to do, not by command; setcraft sits inside curation; and the page's own text stays lowercase, as today.

for each decision, provide:

- context.
- affected issues and dependencies.
- available alternatives.
- a recommended proposal, where appropriate.
- trade-offs.
- consequences of choosing each alternative.
- relevant risks or warnings.
- an explicit place for the decider to record the final decision.

identify dependencies between decisions and resolve circular dependencies in the proposed decision sequence.

integrate these decisions into the ecosystem's existing decision management process. selecta's tickets are still in [plan.md](plan.md), until its backlog moves into github issues ([MIG2](plan.md#mig2)), so each decision goes in the ticket that waits on it, under a `##### needs: <n> decisions` heading, numbered, each with its question, a `proposed:` answer, a `why:` paragraph saying what forces the decision, and `open`, as [G13](plan.md#g13)'s decisions are written. the ecosystem's decision register reads them from there. a decision that binds selecta's whole product, rather than one ticket, goes in the plan's [open decisions](plan.md#open-decisions) table.

## 19. expected deliverables

produce or update the appropriate project artifacts according to the ecosystem's existing documentation and scm conventions.

expected deliverables include:

- project vision and scope.
- current-state functionality inventory.
- target information architecture.
- feature-to-domain mapping.
- navigation hierarchy.
- representative user journeys.
- homepage and domain page designs.
- reusable interaction and visual design specifications.
- architectural assessment.
- shared session context proposal.
- workflow architecture proposal.
- migration strategy.
- testing and validation strategy.
- open decisions.
- implementation plan.
- dependencies and sequencing.
- appropriately scoped implementation issues.

include representative wireframes or interface prototypes where they materially improve the design discussion.

where these deliverables go:

- the design, its target information architecture, navigation, page designs, visual and interaction specifications, and the wireframes as plain html beside it, is W26's `docs/design.md`, which `project.yaml` then names as selecta's design document.
- the vision and scope belong to [DOC2](plan.md#doc2), the product's documents, which the redesign feeds rather than duplicates.
- the implementation plan, its tickets, dependencies and sequencing go in [plan.md](plan.md): W26's section is updated, and each new ticket gets its own section and a stable anchor. each new ticket's id comes from the ecosystem's id tool, never guessed, and an existing ticket whose requirements change is updated in its own section.
- the developer approves every new ticket and every github issue before it is written.

ensure that project documentation, plans, manifests, issues and dependencies remain synchronized according to established ecosystem conventions.

avoid introducing parallel documentation structures where existing documents can accommodate the required information.

## 20. project acceptance criteria

the project should be considered successful when:

- users can identify where to go based on what they want to accomplish.
- existing functionality remains accessible and operational.
- existing functionality is organized into clearly defined domains.
- new features can be integrated without expanding a flat command directory.
- users can access individual tools directly.
- navigation and page structures are consistent.
- the interface communicates available capabilities and limitations accurately.
- applicable tools can reuse shared information where supported.
- guided workflows complement individual tools without duplicating their implementations.
- source modifications remain explicit and appropriately safeguarded.
- existing privacy guarantees remain intact.
- the interface remains usable and responsive with realistically large music collections.
- selecta retains its existing visual and product identity.
- the implementation is documented, maintainable and extensible.

## 21. execution instructions

begin by investigating the existing ecosystem and selecta implementation.

use the existing documentation, scm, issue management, planning and decision-making conventions.

do not begin by immediately rewriting the frontend.

first:

1. establish the current state.
2. reconcile this proposal with existing and planned functionality.
3. identify gaps, overlaps and dependencies.
4. propose the target product architecture.
5. identify and document decisions requiring approval.
6. establish the project scope and delivery boundaries.
7. propose a coherent implementation plan.
8. identify existing issues requiring updates and new issues requiring creation.

present the resulting project proposal and unresolved decisions for review before committing to significant architectural changes.

once the relevant decisions are finalized, propagate them to all affected open issues.

the objective is not simply to make selecta look better.

the objective is to transform selecta into a coherent, scalable and discoverable music library workspace while preserving its underlying principles and technical capabilities.

the commands are the implementation; the workflows are the product.
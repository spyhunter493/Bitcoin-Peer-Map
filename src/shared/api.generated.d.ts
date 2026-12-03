// Generated from src/server/openapi.json. Run npm run generate:api; do not edit.
export interface paths {
    "/api/peers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Peers
         * @description Anonymous access is available in public viewing mode. In authenticated or redacted mode, this detailed endpoint requires a valid viewing or administrator bearer token or remembered browser session. Viewing tokens cannot authorize management.
         */
        get: operations["list_peers_api_peers_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/peer/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Connect Peer */
        post: operations["connect_peer_api_peer_connect_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/peer/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Disconnect Peer */
        post: operations["disconnect_peer_api_peer_disconnect_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/peer/ban": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Ban Peer */
        post: operations["ban_peer_api_peer_ban_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/peer/unban": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Unban Peer */
        post: operations["unban_peer_api_peer_unban_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/bans": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Bans
         * @description Anonymous access is available in public viewing mode. In authenticated or redacted mode, this detailed endpoint requires a valid viewing or administrator bearer token or remembered browser session. Viewing tokens cannot authorize management.
         */
        get: operations["list_bans_api_bans_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/bans/clear": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Clear Bans */
        post: operations["clear_bans_api_bans_clear_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/info": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Dashboard Info
         * @description Includes node_metrics: Bitcoin Knots uptime, P2P totals, and average P2P rates between RPC samples. Unavailable metrics and rates without a valid baseline are null. Includes services: the P2P service names advertised by this node, from getnetworkinfo.localservicesnames. An empty array means no services are advertised; null means service information is unavailable. Includes updates: the cached application update status. Dashboard reads do not trigger GitHub requests; the server checks once every 24 hours. Updates compare stable release versions, never unreleased main commits. Development builds skip checks. Blockchain ibd is true during initial block download, false only when explicitly complete, and null when unavailable. Includes bitcoin_network: configured chain and default peer connection port. Explicit peer ports are preserved; I2P requires :0. Blockchain txindex_status distinguishes disabled, syncing, ready, and unknown; txindex_height reports the indexed height. The legacy indexed boolean indicates index presence, not readiness.
         *
         *     Anonymous access is available in public viewing mode. In authenticated or redacted mode, this detailed endpoint requires a valid viewing or administrator bearer token or remembered browser session. Viewing tokens cannot authorize management.
         */
        get: operations["dashboard_info_api_info_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/mempool": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Mempool
         * @description Anonymous access is available in public viewing mode. In authenticated or redacted mode, this detailed endpoint requires a valid viewing or administrator bearer token or remembered browser session. Viewing tokens cannot authorize management.
         */
        get: operations["mempool_api_mempool_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/blockchain": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Blockchain
         * @description Anonymous access is available in public viewing mode. In authenticated or redacted mode, this detailed endpoint requires a valid viewing or administrator bearer token or remembered browser session. Viewing tokens cannot authorize management.
         */
        get: operations["blockchain_api_blockchain_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/blocks/recent": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Recent Blocks
         * @description Anonymous access is available in public viewing mode. In authenticated or redacted mode, this detailed endpoint requires a valid viewing or administrator bearer token or remembered browser session. Viewing tokens cannot authorize management.
         */
        get: operations["recent_blocks_api_blocks_recent_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/rpc-info": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Rpc Info
         * @description Anonymous access is available in public viewing mode. In authenticated or redacted mode, this detailed endpoint requires a valid viewing or administrator bearer token or remembered browser session. Viewing tokens cannot authorize management.
         */
        get: operations["rpc_info_api_rpc_info_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/chain-tips": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Chain Tips
         * @description Loads tips within 15 seconds including RPC queue time. Required tips have up to 10 seconds; optional blockchain metadata has up to 5 seconds concurrently. Up to 100 header ages are enriched by 4 workers for at most 5 seconds within the overall deadline. Optional timeouts preserve valid tips with null ages. Completed partial results are shared for 5 seconds; ages and generated_at are refreshed on independent returned copies.
         *
         *     Anonymous access is available in public viewing mode. In authenticated or redacted mode, this detailed endpoint requires a valid viewing or administrator bearer token or remembered browser session. Viewing tokens cannot authorize management.
         */
        get: operations["chain_tips_api_chain_tips_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/connectivity": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Connectivity
         * @description Anonymous access is available in public viewing mode. In authenticated or redacted mode, this detailed endpoint requires a valid viewing or administrator bearer token or remembered browser session. Viewing tokens cannot authorize management.
         */
        get: operations["connectivity_api_connectivity_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/connectivity/api-prompt-ack": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Acknowledge Connectivity Prompt */
        post: operations["acknowledge_connectivity_prompt_api_connectivity_api_prompt_ack_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/geodb/toggle-db-only": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Toggle Geoip Api
         * @deprecated
         * @description Retired without side effects. Reload the dashboard or use POST /api/geodb/db-only with {"enabled": boolean}. Authentication and same-origin protection still apply.
         */
        post: operations["toggle_geoip_api_api_geodb_toggle_db_only_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/geodb/toggle-auto-update": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Toggle Auto Update
         * @deprecated
         * @description Retired without side effects. Reload the dashboard or use POST /api/geodb/auto-update with {"enabled": boolean}. Authentication and same-origin protection still apply.
         */
        post: operations["toggle_auto_update_api_geodb_toggle_auto_update_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/geodb/update": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Update Database
         * @description Validates streamed IPv4/IPv6 location rows in a worker and merges valid rows transactionally using timestamp precedence. Invalid rows are skipped and cannot replace local records. If no valid rows remain, the import fails without changing local records.
         */
        post: operations["update_database_api_geodb_update_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/stats": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Node Metrics
         * @description RPC-only node metrics from uptime and getnettotals, shared with /api/info.node_metrics. The legacy system_stats response key is retained; no dashboard host metrics are collected.
         *
         *     Anonymous access is available in public viewing mode. In authenticated or redacted mode, this detailed endpoint requires a valid viewing or administrator bearer token or remembered browser session. Viewing tokens cannot authorize management.
         */
        get: operations["stats_api_stats_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/config": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Config
         * @description Runtime configuration without credentials. build.version is the release tag or dev; build.revision is the exact source commit. build.updates contains cached release update status.
         *
         *     Anonymous access is available in public viewing mode. In authenticated or redacted mode, this detailed endpoint requires a valid viewing or administrator bearer token or remembered browser session. Viewing tokens cannot authorize management.
         *     Includes saved and effective optional-server-request policy under outbound.
         */
        get: operations["config_api_config_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/stream/system": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Node Metrics Stream
         * @description Anonymous access is available in public viewing mode. In authenticated or redacted mode, this detailed endpoint requires a valid viewing or administrator bearer token or remembered browser session. Viewing tokens cannot authorize management.
         */
        get: operations["system_stream_api_stream_system_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Dashboard */
        get: operations["dashboard__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/verify": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Verify Admin Token
         * @description Verify an administrator credential. With X-BPM-Remember: 1, successful explicit bearer verification and a same-origin Origin issue a persistent HttpOnly browser cookie for 30 days. Verification without this opt-in remains cookie-free. Sessions expire absolutely and are revoked by logout or application restart.
         */
        post: operations["verify_admin_token"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/geodb/db-only": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Set Database-only Mode
         * @description Set enabled=true to disable external peer location lookups. The dashboard API Lookup checkbox uses the inverse of this setting. Settings are persisted before changing live state.
         */
        post: operations["set_geodb_db_only"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/geodb/auto-update": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Set Automatic GeoIP Updates
         * @description Enabling schedules an immediate update. Disabling cancels future scheduling and lets an active import finish. Settings are persisted before changing live state.
         */
        post: operations["set_geodb_auto_update"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/healthz": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** HTTP liveness */
        get: operations["healthz"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/access": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Viewing Access Mode
         * @description Public minimal bootstrap used before detailed polling. Session status is private/no-store and varies by Cookie.
         */
        get: operations["viewing_access_mode"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/view/verify": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Verify Viewing Token
         * @description Verify a viewing or administrator credential. With X-BPM-Remember: 1, successful explicit bearer verification and a same-origin Origin issue persistent HttpOnly browser sessions for 30 days. An administrator token signs in to viewing and management together using separate cookies; a viewing token grants viewing only. The remembered response reports management access and its remaining lifetime. Verification without this opt-in remains cookie-free. Sessions expire absolutely and are revoked by logout or application restart.
         */
        post: operations["verify_viewing_token"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/config/outbound": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Optional Outbound Request Policy
         * @description Anonymous access is available in public viewing mode. In authenticated or redacted mode, this detailed endpoint requires a valid viewing or administrator bearer token or remembered browser session. Viewing tokens cannot authorize management.
         */
        get: operations["get_optional_outbound_policy"];
        put?: never;
        /**
         * Change Optional Outbound Preference
         * @description Persist one preference atomically, then apply effective policy and cancel disabled feature-owned optional requests. A deployment-level prohibition cannot be overridden. Does not disable configured Bitcoin RPC, local hydration, or local persistence.
         */
        post: operations["set_optional_outbound_preference"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/view/aggregate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Redacted Viewing Aggregate
         * @description Anonymous aggregate reads are allowed in public and redacted modes. Authenticated mode requires a viewing or administrator bearer token even for this endpoint. Uses the cached peer snapshot and starts no RPC work.
         */
        get: operations["redacted_viewing_aggregate"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/view/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Lock Viewing and Management Browser Sessions
         * @description Revoke and clear viewing and management browser session cookies. Requires an explicit same-origin Origin, including when no valid credential remains. Does not revoke configured bearer tokens.
         */
        post: operations["logout_view_sessions"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Lock Management Browser Sessions
         * @description Revoke and clear management browser session cookies. Requires an explicit same-origin Origin, including when no valid credential remains. Does not revoke configured bearer tokens.
         */
        post: operations["logout_admin_sessions"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/wallets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Watch-only Wallet Balances
         * @description Requires administrator bearer authentication or a remembered management session in every viewing mode, including public. Viewing credentials do not authorize wallet access. HEAD uses the same authorization as GET. Responses and errors are private, no-store and vary by Authorization and Cookie. Authentication precedes wallet data, cache, and RPC work. Node wallet RPC permission or capability failures are wallet availability states, not BPM authentication failures. Lazily reads loaded watch-only wallets. Descriptor balances use mine; legacy watch-only balances use watchonly. External-signer and private-key wallets are excluded. Per-wallet failures remain separate from node monitoring. No wallet loading, imports, signing, rescans, or spending are performed.
         */
        get: operations["get_wallet_balances"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/wallets/preferences": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Shared Wallet Ticker Preferences
         * @description Requires administrator bearer authentication or a remembered management session in every viewing mode, including public. Viewing credentials do not authorize wallet access. HEAD uses the same authorization as GET. Responses and errors are private, no-store and vary by Authorization and Cookie. Authentication precedes wallet data, cache, and RPC work. Node wallet RPC permission or capability failures are wallet availability states, not BPM authentication failures. Reads saved settings without contacting Bitcoin wallet RPCs.
         */
        get: operations["get_wallet_ticker_preferences"];
        put?: never;
        /**
         * Save Shared Wallet Ticker Preferences
         * @description Requires administrator bearer authentication or a remembered management session in every viewing mode, including public. Viewing credentials do not authorize wallet access. HEAD uses the same authorization as GET. Responses and errors are private, no-store and vary by Authorization and Cookie. Authentication precedes wallet data, cache, and RPC work. Node wallet RPC permission or capability failures are wallet availability states, not BPM authentication failures. Atomically saves shared selections and display settings before changing memory. Newly selected wallets must be verified eligible; existing unavailable selections may be retained or removed. Returns committed preferences and revision.
         */
        post: operations["set_wallet_ticker_preferences"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/peer-policy": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Inspect Inbound Policy
         * @description Administrator-only configuration, evidence and recent decisions, including in public viewing mode. No-store responses; reads never collect evidence or trigger node actions.
         */
        get: operations["get_peer_policy"];
        put?: never;
        /**
         * Configure Inbound Policy
         * @description Apply the complete policy configuration with an expected revision. Off is the default. Automatic requires a fresh Preview trial; explicit activation grants browser-independent node automation. Origin protection and administrator authentication apply. A persistent failure pause requires an explicit switch to Preview followed by a fresh trial; changing other settings or restarting does not resume automation.
         */
        post: operations["configure_peer_policy"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/peer-policy/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Inspect Compact Inbound Policy Status
         * @description Administrator-only toolbar status, including on public dashboards. Private, no-store responses. Contains no connection evidence or addresses; reads never inspect the peer set, collect evidence, or contact RPC. HEAD has identical authentication rules.
         */
        get: operations["get_peer_policy_status"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/history/settings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * History Settings
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_history_settings"];
        put?: never;
        /**
         * History Settings
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        post: operations["post_api_history_settings"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/history/events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * History Events
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_history_events"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/history/trends": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * History Trends
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_history_trends"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/history/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * History Summary
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_history_summary"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/diagnostics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Diagnostics
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_diagnostics"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/alerts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Alerts
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_alerts"];
        put?: never;
        /**
         * Alerts
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        post: operations["post_api_alerts"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/alerts/settings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Alerts Settings
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_alerts_settings"];
        put?: never;
        /**
         * Alerts Settings
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        post: operations["post_api_alerts_settings"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/peer-policy/annotations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Peer-Policy Annotations
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_peer_policy_annotations"];
        put?: never;
        /**
         * Peer-Policy Annotations
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        post: operations["post_api_peer_policy_annotations"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/saved-views": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Saved-Views
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_saved_views"];
        put?: never;
        /**
         * Saved-Views
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        post: operations["post_api_saved_views"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/history/connections": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * History Connections
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_history_connections"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/history/connection": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * History Connection
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_history_connection"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/history/policy-outcomes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Detailed Policy Outcomes
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_history_policy_outcomes"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/history/policy-attempts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Policy Attempts
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_history_policy_attempts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/history/markers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * History Markers
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin.
         */
        get: operations["get_api_history_markers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/history/inspection": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Inspect Current Connection
         * @description Administrator-only in every viewing mode. GET/HEAD and errors are private, no-store. Authentication precedes parsing and storage work. Cookie-authenticated mutations require the matching browser Origin. Read-only cached inspection. A connection mismatch or stale snapshot returns409 without probing RPC.
         */
        post: operations["post_api_history_inspection"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/backups": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Backup status
         * @description Administrator-only application recovery. Authentication precedes parsing, capture and streaming. Responses and errors are private, no-store. Cookie-authenticated mutations require a matching browser Origin.
         */
        get: operations["get_backup_status"];
        put?: never;
        /**
         * Create backup
         * @description Administrator-only application recovery. Authentication precedes parsing, capture and streaming. Responses and errors are private, no-store. Cookie-authenticated mutations require a matching browser Origin.
         */
        post: operations["post_create_backup"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/backups/delete": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Delete backup
         * @description Administrator-only application recovery. Authentication precedes parsing, capture and streaming. Responses and errors are private, no-store. Cookie-authenticated mutations require a matching browser Origin.
         */
        post: operations["post_delete_backup"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/backups/download": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Download backup
         * @description Administrator-only application recovery. Authentication precedes parsing, capture and streaming. Responses and errors are private, no-store. Cookie-authenticated mutations require a matching browser Origin.
         */
        get: operations["get_download_backup"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        AddressRequest: {
            /**
             * @description Omitted or null becomes the empty string; other values must be strings.
             * @default
             */
            address: string | null;
        };
        PeerIdRequest: {
            /** @description Omitted or null becomes null. Numbers and nonempty strings are accepted only when Number(value) is a safe integer; numeric-string compatibility is preserved. */
            peer_id?: number | string | null;
        };
        ErrorResponse: {
            /** @description Description of the request error. */
            detail: string;
            /** @description Optional machine-readable error code, including admin_required, management_disabled, admin_rate_limited, endpoint_retired, or rpc_busy. */
            code?: string;
        };
        UpdateStatus: {
            /** @description Whether the latest published stable release has a higher semantic version than the installed release. */
            update_available: boolean;
            /** @description Latest published stable release tag; null before a check or when no release exists. */
            latest_version: string | null;
            /** @description GitHub Release notes URL for a newer stable release; null when no update is available. */
            changes_url: string | null;
            /** @description Unix timestamp in seconds of the last completed check, including failures. */
            checked_at: number | null;
            /** @description Whether the last check failed. A previously known update is retained. */
            check_failed: boolean;
        };
        ProviderHealth: {
            /** @enum {string} */
            state: "unknown" | "healthy" | "unavailable" | "rate_limited" | "disabled";
            consecutive_failures: number;
            last_error: string | null;
            /** @description Unix timestamp in seconds. */
            last_success_at: number | null;
            /** @description Unix timestamp in seconds. */
            last_failure_at: number | null;
            /** @description Provider requests resume at or after this Unix timestamp. Null means no cooldown. Quota headers and provider outage backoff govern attempts independently of the reachability probe. After five consecutive failures, outage backoff starts at 30 seconds and doubles to a five-minute maximum. */
            retry_at: number | null;
        };
        ConnectivityStatus: {
            /**
             * @description Independent optional internet reachability status; disabled means no probe is scheduled by policy and does not claim connectivity.
             * @enum {string}
             */
            internet_state: "green" | "yellow" | "red" | "disabled";
            /** @description GeoIP has fewer than five consecutive failures and is outside its rate-limit cooldown. */
            api_available: boolean;
            /** @description Consecutive GeoIP failures only. */
            api_consecutive_failures: number;
            geo_db_only_mode: boolean;
            api_down_prompt: boolean;
            providers: {
                geoip: components["schemas"]["ProviderHealth"];
            };
        };
        BitcoinNetwork: {
            /** @enum {string} */
            chain: "main" | "test" | "testnet4" | "signet" | "regtest";
            /** @description Default P2P connection port for the configured chain; independent of BITCOIN_RPC_PORT. */
            default_peer_port: number;
        };
        EnabledRequest: {
            /** @description Desired state; repeating the same value is a no-op. */
            enabled: boolean;
        };
        Peer: {
            id: number;
            /** @description RPC network name, or inferred family. Known names are ipv4, ipv6, onion, i2p, cjdns; unknown RPC names are retained. */
            network: string;
            ip: string;
            /** @description Port text extracted from addr; empty string when no port is present. It is not normalized into a number. */
            port: string;
            direction: components["schemas"]["PeerDirection"];
            addr: string;
            subver: string;
            bytessent: number;
            bytesrecv: number;
            /** @description Average bytes received per second by the Bitcoin node from this peer between consecutive successful getpeerinfo observations, timed by a monotonic clock at RPC response arrival. Zero is a valid measured rate. Null means no valid baseline, a missing or reset receive counter, a changed connection identity, a failed poll, a nonpositive or greater-than-30-second observation interval, or a snapshot older than 30 seconds. Dashboard reads and GeoIP enrichment do not resample rates. */
            rx_bps: number | null;
            /** @description Average bytes sent per second by the Bitcoin node to this peer between consecutive successful getpeerinfo observations, timed by a monotonic clock at RPC response arrival. Zero is a valid measured rate. Null means no valid baseline, a missing or reset send counter, a changed connection identity, a failed poll, a nonpositive or greater-than-30-second observation interval, or a snapshot older than 30 seconds. Dashboard reads and GeoIP enrichment do not resample rates. */
            tx_bps: number | null;
            bytessent_fmt: string;
            bytesrecv_fmt: string;
            /** @description Measured ping in fractional milliseconds. Null means no valid measurement; measured zero is valid. */
            ping_ms: number | null;
            conntime: number;
            conntime_fmt: string;
            version: number;
            connection_type: string;
            connection_type_abbrev: string;
            services: string[];
            services_abbrev: string;
            /** @description True only when the exact normalized host and explicit port were observed in the latest valid getnodeaddresses inventory. False means not observed or unavailable; it never confirms absence from Addrman. */
            in_addrman: boolean;
            /**
             * @description present: exact endpoint observed; not_returned: endpoint omitted from the latest valid filtered inventory, including an empty inventory; unavailable: inventory failed, has not loaded, or the peer endpoint is unusable. Omission does not confirm absence from Addrman.
             * @enum {string}
             */
            addrman_status: "present" | "not_returned" | "unavailable";
            location: string;
            /** @enum {string} */
            location_status: "pending" | "private" | "ok" | "unavailable";
            geo: components["schemas"]["GeoMetadata"];
            /** @description Whether this peer has a public IPv4 or IPv6 address, using the same server classification as GeoIP lookup eligibility. Private, reserved, malformed, and overlay addresses are excluded. Independent of whether location or provider data is available. */
            is_public: boolean;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            continent: unknown;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            continentCode: unknown;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            countryCode: unknown;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            region: unknown;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            regionName: unknown;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            city: unknown;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            district: unknown;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            zip: unknown;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            timezone: unknown;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            currency: unknown;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            isp: unknown;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            org: unknown;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            as: unknown;
            /** @description GeoIP metadata retained from the dataset/provider; consumers must check its type before rendering. */
            asname: unknown;
            country: string;
            lat: number;
            lon: number;
            /** @description Raw provider offset or database utc_offset; defaults to 0. */
            offset: unknown;
            /** @description Raw provider flag or database 0/1; defaults to false. */
            mobile: unknown;
            /** @description Raw provider flag or database 0/1; defaults to false. */
            proxy: unknown;
            /** @description Raw provider flag or database 0/1; defaults to false. */
            hosting: unknown;
            minping: number | null;
            lastsend: number | null;
            lastrecv: number | null;
            startingheight: number | null;
            synced_headers: number | null;
            synced_blocks: number | null;
            minfeefilter: number | null;
            mapped_as: number | null;
            addr_relay_enabled: boolean | null;
            relaytxes: boolean | null;
            transport_protocol_type: string;
            session_id: string;
            addrlocal: string;
            bip152_hb_from: boolean;
            bip152_hb_to: boolean;
            last_transaction: number;
            last_block: number;
            timeoffset: number;
            addr_processed: number;
            addr_rate_limited: number;
            permissions: string[];
        } & {
            [key: string]: unknown;
        };
        GeoMetadata: {
            /**
             * @description Provenance of the winning location record. Legacy records report unknown; absent locations report null.
             * @enum {string|null}
             */
            source: "dataset" | "ip_api" | "unknown" | null;
            /** @description Location observation Unix timestamp, not dataset download time. */
            observed_at: number | null;
            /** @description Seconds since observation; null for missing, zero, or future timestamps. */
            age_seconds: number | null;
            /**
             * @description Usable locations become stale at 30 days. Stale and unknown-age public locations refresh when API lookup is enabled; existing coordinates remain usable. Failed refreshes retry after one hour, and missing locations retry after one minute.
             * @enum {string}
             */
            freshness: "fresh" | "stale" | "unknown" | "unavailable";
            /** @constant */
            stale_after_seconds: 2592000;
        };
        /** @enum {string} */
        NetworkFamily: "ipv4" | "ipv6" | "onion" | "i2p" | "cjdns";
        /** @enum {string} */
        PeerDirection: "IN" | "OUT";
        PeerStatus: {
            connected: boolean | null;
            last_success_at: number | null;
            last_attempt_at: number | null;
            /** @description Snapshot age in seconds, null before the first successful read. */
            age_seconds: number | null;
            stale_after_seconds: number;
            error: string | null;
        };
        PeerSnapshot: {
            peers: components["schemas"]["Peer"][];
            status: components["schemas"]["PeerStatus"];
        };
        NodeAddress: {
            address: string;
            port: number | null;
            score: number;
        };
        NetworkDetails: {
            reachable: boolean;
            limited: boolean;
            proxy: string;
            localaddresses: components["schemas"]["NodeAddress"][];
        };
        NetworkSummary: {
            ipv4: components["schemas"]["NetworkDetails"];
            ipv6: components["schemas"]["NetworkDetails"];
            onion: components["schemas"]["NetworkDetails"];
            i2p: components["schemas"]["NetworkDetails"];
            cjdns: components["schemas"]["NetworkDetails"];
        };
        NetworkScores: {
            ipv4: number | null;
            ipv6: number | null;
        };
        NodeTraffic: {
            download_bytes: number;
            upload_bytes: number;
            download_fmt: string;
            upload_fmt: string;
        };
        NodeMetrics: {
            uptime: string | null;
            uptime_sec: number | null;
            download_bytes: number | null;
            upload_bytes: number | null;
            /** @description Received bytes/second, null before a rate baseline or when unavailable. */
            rx_bps: number | null;
            /** @description Sent bytes/second, null before a rate baseline or when unavailable. */
            tx_bps: number | null;
            ts: number;
        };
        GeoDatabaseStats: {
            /** @enum {string} */
            status: "disabled" | "closed" | "not_found" | "ok" | "error";
            entries: number;
            size_bytes: number;
            last_updated: number | null;
            oldest_updated: number | null;
            db_path: string;
            error?: string;
        };
        GeoStats: {
            /** @enum {string} */
            status: "disabled" | "closed" | "not_found" | "ok" | "error";
            entries: number;
            size_bytes: number;
            last_updated: number | null;
            oldest_updated: number | null;
            db_path: string;
            error?: string;
            auto_lookup: boolean;
            auto_update: boolean;
            db_only_mode: boolean;
            newest_age_seconds?: number | null;
            newest_age_days?: number | null;
            oldest_age_days?: number | null;
        };
        DashboardBlockchain: {
            size_gb: number;
            pruned: boolean;
            /** @description Legacy presence indicator: true for a valid syncing or ready transaction index. */
            indexed: boolean;
            /** @description Initial block download; null when unavailable. */
            ibd: boolean | null;
            /**
             * @description Missing txindex in a successful index response means disabled. Failed or malformed readiness information means unknown.
             * @enum {string}
             */
            txindex_status: "disabled" | "syncing" | "ready" | "unknown";
            /** @description Last indexed block height when readiness information is valid; otherwise null. */
            txindex_height: number | null;
        };
        LastBlock: {
            height: number;
            time: number;
        };
        DashboardInfo: {
            blockchain: components["schemas"]["DashboardBlockchain"] | null;
            last_block: components["schemas"]["LastBlock"] | null;
            subversion: string | null;
            connected: number | null;
            services: string[] | null;
            network_details: components["schemas"]["NetworkSummary"] | null;
            network_scores: components["schemas"]["NetworkScores"] | null;
            node_traffic: components["schemas"]["NodeTraffic"] | null;
            node_metrics: components["schemas"]["NodeMetrics"];
            mempool_size: number | null;
            bitcoin_network: components["schemas"]["BitcoinNetwork"];
            /**
             * @description Independent optional internet reachability status; disabled means no probe is scheduled by policy and does not claim connectivity.
             * @enum {string}
             */
            internet_state: "green" | "yellow" | "red" | "disabled";
            api_available: boolean;
            geo_db_only_mode: boolean;
            providers: {
                geoip: components["schemas"]["ProviderHealth"];
            };
            geo_db_stats: components["schemas"]["GeoStats"];
            updates: components["schemas"]["UpdateStatus"];
        };
        RecentBlock: {
            height: number;
            hash: string;
            time: number;
            size: number;
            size_mb: number;
            weight: number;
            tx_count: number;
            version: number | null;
            difficulty: number | null;
            age_seconds: number | null;
        };
        RecentBlocksSummary: {
            chain: string | null;
            tip_height: number;
            count: number;
            latest_time: number | null;
            total_size: number;
            avg_size_mb: number;
            total_transactions: number;
            avg_transactions: number;
            generated_at: number;
        };
        RecentBlocksResponse: {
            success: boolean;
            blocks: components["schemas"]["RecentBlock"][];
            error: string | null;
            summary: components["schemas"]["RecentBlocksSummary"] | null;
        };
        ChainTip: {
            height: number;
            hash: string;
            branch_length: number;
            status: string;
            status_label: string;
            time: number | null;
            age_seconds: number | null;
            is_active: boolean;
        };
        ChainTipsSummary: {
            chain: string | null;
            best_height: number | null;
            best_hash: string | null;
            total: number;
            active_count: number;
            non_active_count: number;
            fork_count: number;
            headers_only_count: number;
            latest_non_active_height: number | null;
            latest_non_active_status: string | null;
            counts_by_status: {
                [key: string]: number;
            };
            /** @description More tips exist than the 100-tip age lookup cap. */
            age_lookup_limited: boolean;
            /** @constant */
            age_lookup_limit: 100;
            /** @description Header age enrichment exceeded its time budget; some ages may be unavailable. */
            age_lookup_timed_out: boolean;
            /** @description Unix timestamp in seconds for this returned copy. */
            generated_at: number;
        };
        ChainTipsResponse: {
            success: boolean;
            tips: components["schemas"]["ChainTip"][];
            error: string | null;
            summary: components["schemas"]["ChainTipsSummary"] | null;
        };
        MempoolData: {
            size?: number | null;
            /** @description RPC extension retained without type validation. */
            bytes?: unknown;
            /** @description RPC extension retained without type validation. */
            usage?: unknown;
            /** @description RPC extension retained without type validation. */
            total_fee?: unknown;
            /** @description RPC extension retained without type validation. */
            maxmempool?: unknown;
            /** @description RPC extension retained without type validation. */
            mempoolminfee?: unknown;
            /** @description RPC extension retained without type validation. */
            minrelaytxfee?: unknown;
            /** @description RPC extension retained without type validation. */
            fullrbf?: unknown;
            /** @description RPC extension retained without type validation. */
            unbroadcastcount?: unknown;
        } & {
            [key: string]: unknown;
        };
        BlockchainData: {
            chain?: string | null;
            blocks?: number | null;
            bestblockhash?: string | null;
            size_on_disk?: number | null;
            pruned?: boolean | null;
            initialblockdownload: boolean | null;
            /** @description RPC extension retained without type validation. */
            headers?: unknown;
            /** @description RPC extension retained without type validation. */
            difficulty?: unknown;
            /** @description RPC extension retained without type validation. */
            mediantime?: unknown;
            /** @description RPC extension retained without type validation. */
            softforks?: unknown;
        } & {
            [key: string]: unknown;
        };
        MempoolResponse: {
            mempool: components["schemas"]["MempoolData"] | null;
            error: string | null;
        };
        BlockchainResponse: {
            blockchain: components["schemas"]["BlockchainData"] | null;
            error: string | null;
        };
        ActionResponse: {
            success: boolean;
            error?: string;
            address?: string;
            banned_ip?: string;
            network?: string;
        };
        BansResponse: {
            success: boolean;
            /** @description Raw listbanned response, normally an array of ban entries. Retained without shape validation; empty array on failure. */
            bans: unknown;
            error?: string;
        };
        /** @description Conventional listbanned entry; listbanned is passed through unchanged rather than validated against this schema. */
        BanEntry: {
            address: string;
            ban_created: number;
            banned_until: number;
        } & {
            [key: string]: unknown;
        };
        SuccessResponse: {
            success: boolean;
        };
        GeoUpdateResponse: {
            success: boolean;
            message: string;
            skipped_rows: number;
            added_rows?: number;
            updated_rows?: number;
        };
        GeoDbOnlyResponse: {
            success: boolean;
            geo_db_only_mode: boolean;
            message: string;
        };
        GeoAutoUpdateResponse: {
            success: boolean;
            auto_update: boolean;
            message: string;
        };
        StatsResponse: {
            system_stats: components["schemas"]["NodeMetrics"];
        };
        RpcInfo: {
            scheme: string;
            host: string;
            port: number;
            /** @enum {string} */
            network: "main" | "test" | "testnet4" | "signet" | "regtest";
            endpoint: string;
        };
        ConfigResponse: {
            bitcoin_rpc: {
                scheme: string;
                host: string;
                port: number;
                /** @enum {string} */
                network: "main" | "test" | "testnet4" | "signet" | "regtest";
                endpoint: string;
                verify_tls: boolean;
                timeout: number;
                startup_timeout: number;
                username_configured: boolean;
                password_configured: boolean;
                password_file_configured: boolean;
            };
            server: {
                listen_address: string;
                listen_port: number;
                /** @enum {string} */
                log_level: "debug" | "info" | "warn" | "error";
            };
            management: {
                enabled: boolean;
            };
            geoip: {
                enabled: boolean;
                auto_update_override: boolean | null;
            };
            build: {
                version: string;
                revision: string;
                revision_known: boolean;
                asset_revision: string;
                revision_url: string;
                updates: components["schemas"]["UpdateStatus"];
            };
            repository: {
                github: string;
                url: string;
            };
            data: {
                data_dir: string;
            };
            outbound: components["schemas"]["OutboundPolicyResponse"];
        };
        HealthResponse: {
            /** @constant */
            status: "ok";
        };
        SystemConnectedEvent: {
            /** @constant */
            type: "connected";
        };
        /** @description Minimal access-mode and remembered-session bootstrap. Contains no node details, credentials, paths, or peer data. */
        AccessResponse: {
            /** @enum {string} */
            mode: "public" | "authenticated" | "redacted";
            authentication_available: boolean;
            /** @description A remembered viewing or management browser session is active. */
            viewing_authenticated: boolean;
            /** @description A remembered management browser session is active. */
            management_authenticated: boolean;
            /** @description Administrator management access is configured. This flag reveals no wallet information. */
            management_available: boolean;
            /** @description Remaining absolute lifetime of the remembered management session, in seconds; null when no management session is active. Reads never extend this lifetime. */
            management_expires_in_seconds: number | null;
        };
        OutboundPreferences: {
            optional_outbound: boolean;
            geoip_dataset_downloads: boolean;
            release_checks: boolean;
            reachability_checks: boolean;
        };
        /** @description Saved preferences and effective optional-server-request policy. Bitcoin RPC and local database reads/writes remain independent. Provider credentials and secret-file paths are never returned. */
        OutboundPolicyResponse: {
            preferences: components["schemas"]["OutboundPreferences"];
            effective: {
                geoip_lookups: boolean;
                dataset_downloads: boolean;
                release_checks: boolean;
                reachability_probes: boolean;
            };
            forced_disabled: boolean;
            provider: {
                /** @enum {string} */
                name: "ip-api";
                /** @enum {string} */
                transport: "http";
            };
        };
        OutboundPreferenceRequest: {
            /** @enum {string} */
            preference: "optional_outbound" | "geoip_dataset_downloads" | "release_checks" | "reachability_checks";
            enabled: boolean;
        };
        /** @description A range of five counts: min is rounded down to a multiple of five and max is min+4. Zero is represented as 0-4. */
        CountRange: {
            min: number;
            max: number;
        };
        /** @description Explicit anonymous aggregate allowlist, with cached peer counts grouped into ranges of five. No exact total, peer identifiers, endpoints, precise locations, providers, paths, credentials, timestamps, or raw errors. Retained counts during a monitoring gap are marked unavailable or unknown; bucketing is not an anonymity guarantee. */
        ViewingAggregateResponse: {
            /** @enum {string} */
            availability: "available" | "unavailable" | "unknown";
            networks: {
                ipv4: components["schemas"]["CountRange"];
                ipv6: components["schemas"]["CountRange"];
                onion: components["schemas"]["CountRange"];
                i2p: components["schemas"]["CountRange"];
                cjdns: components["schemas"]["CountRange"];
            };
            directions: {
                inbound: components["schemas"]["CountRange"];
                outbound: components["schemas"]["CountRange"];
            };
        };
        AuthenticationResponse: {
            success: boolean;
            /** @description Present and true when a persistent browser session cookie was issued. */
            remembered?: boolean;
            /** @description Remaining management-session lifetime in seconds for remembered login; null when management is locked. Reads never extend the absolute lifetime. */
            management_expires_in_seconds?: number | null;
            /** @description Present after remembered dashboard sign-in; true when an administrator session is active. */
            management_authenticated?: boolean;
            /** @description Present after remembered dashboard sign-in; true when an administrator token is configured. */
            management_available?: boolean;
        };
        WalletTickerPreferences: {
            /** @description Exact selected wallet names. Names and selections require administrator access and never appear in URLs or ordinary dashboard configuration. */
            selected_wallets: string[];
            /** @enum {string} */
            unit: "BTC" | "sats";
            /** @enum {integer} */
            rotation_seconds: 5 | 8 | 15 | 30;
            /** @description Pause rotation while balances continue to refresh. */
            paused: boolean;
        };
        WalletPreferencesResponse: {
            preferences: components["schemas"]["WalletTickerPreferences"];
            /** @description Revision incremented after successful preference writes. Compare only within the current application process. */
            revision: number;
        };
        WalletRow: {
            /** @description Exact node wallet name; an empty string identifies the default wallet. */
            name: string;
            /** @enum {string} */
            state: "ready" | "scanning" | "unloaded" | "ineligible" | "unavailable";
            /** @description Node-reported trusted balance in integer satoshis, including qualifying unconfirmed own change. Not a strictly confirmed-output total. */
            balance_sats: number | null;
            /** @description Raw untrusted_pending amount in integer satoshis, separate from trusted self-change. */
            pending_incoming_sats: number | null;
            /** @description Immature coinbase amount, separate from the displayed balance. */
            immature_sats: number | null;
            scanning_progress: number | null;
            /** @description Unix timestamp in seconds of the successful row read; null when no current balance is available. */
            updated_at: number | null;
        };
        WalletSnapshot: {
            /** @enum {string} */
            state: "ready" | "empty" | "partial" | "unsupported" | "unavailable";
            network: string;
            wallets: components["schemas"]["WalletRow"][];
            /** @description Unix timestamp in seconds when this response was composed. */
            generated_at: number;
            /** @description Sanitized wallet capability or availability reason. Never contains wallet names, credentials, or raw node errors. */
            reason: string | null;
        };
        PeerPolicyConfig: {
            /** @enum {string} */
            mode: "off" | "preview" | "automatic";
            listener_allowance: number;
            keep_addresses: string[];
        };
        PeerPolicyPeer: {
            peer_id: number;
            address: string;
            host: string;
            network: string;
            /** @description Peer-reported software user-agent string, preserved as untrusted display text. Null when unavailable, blank, containing control characters or outside the display bound. It does not determine listener eligibility. */
            subver: string | null;
            connection_age_seconds: number | null;
            observed_seconds: number;
            remaining_seconds: number;
            /** @enum {string} */
            status: "candidate" | "protected" | "observing" | "unknown";
            reason: string;
        };
        PeerPolicyEvent: {
            id: string;
            time: number;
            peer_id: number | null;
            address: string | null;
            /** @enum {string} */
            kind: "would_disconnect" | "requested" | "succeeded" | "failed" | "uncertain" | "departure_observed" | "skipped" | "same_host_return" | "paused";
            reason: string;
        };
        PeerPolicySnapshot: {
            available: boolean;
            config: components["schemas"]["PeerPolicyConfig"];
            revision: number;
            /** @enum {string} */
            effective_state: "disabled" | "observing" | "preview" | "running" | "paused";
            reason: string;
            preview_remaining_seconds: number;
            next_action_at: number | null;
            counts: {
                inbound: number;
                candidates: number;
                exempt: number;
            };
            limits: {
                /** @constant */
                grace_seconds: 3600;
                /** @constant */
                observation_seconds: 1800;
                /** @constant */
                attempt_interval_seconds: 300;
                /** @constant */
                max_attempts_per_hour: 6;
                /** @constant */
                address_cooldown_seconds: 1800;
                /** @constant */
                min_total_peers: 12;
                /** @constant */
                min_outbound_peers: 4;
            };
            peers: components["schemas"]["PeerPolicyPeer"][];
            events: components["schemas"]["PeerPolicyEvent"][];
            as_diversity_available: boolean;
            proposal: components["schemas"]["PeerPolicyProposal"];
            results: components["schemas"]["PeerPolicyResults"];
        };
        PeerPolicyRequest: {
            expected_revision: number;
            config: components["schemas"]["PeerPolicyConfig"];
        };
        PeerPolicyProposalEntry: {
            peer_id: number;
            address: string;
            /** @enum {string} */
            action: "planned" | "retained" | "blocked";
            order: number | null;
            proposed_at: number | null;
            reason: string;
        };
        /** @description Read-only conditional proposal for observed inbound connections. Proposed times and order assume no intervening activity, new peers, or health changes; each real request still requires fresh validation. Connection evidence is joined from peers by peer_id and address. */
        PeerPolicyProposal: {
            /** @constant */
            conditional: true;
            planned: number;
            retained: number;
            blocked: number;
            entries: components["schemas"]["PeerPolicyProposalEntry"][];
        };
        /** @description Summary of retained attempts in the last seven days. Accepted requests count RPC acceptances; departure and return totals count distinct attempted connection identities. A later same-host connection may be another device behind a shared address and does not establish peer identity or causation. */
        PeerPolicyResults: {
            /** @description Retention window in seconds; currently seven days (604800). */
            window_seconds: number;
            accepted_requests: number;
            observed_departures: number;
            same_host_returns: number;
        };
        /** @description Administrator-only compact state for the policy toolbar. Contains no peer addresses, Keep list, connection evidence, or events. Reading it never inspects the peer set or triggers RPC. */
        PeerPolicyStatus: {
            available: boolean;
            revision: number;
            /** @enum {string} */
            mode: "off" | "preview" | "automatic";
            /** @enum {string} */
            effective_state: "disabled" | "observing" | "preview" | "running" | "paused";
            reason: string;
        };
        HistorySettings: {
            revision: number;
            enabled: boolean;
            /** @enum {integer} */
            retention_days: 30;
        };
        HistoryEvent: {
            id: string;
            time: number;
            /** @enum {string} */
            source: "peer" | "manual" | "policy";
            kind: string;
            address: string | null;
            peer_id: number | null;
            reason: string;
            connection_id?: string | null;
            action_id?: string | null;
            host?: string | null;
            /** @enum {string} */
            linkage?: "exact_connection" | "snapshot_target" | "same_address" | "legacy_unlinked" | "ambiguous";
        };
        HistoryCoverage: {
            recording: boolean;
            started_at: number | null;
            oldest_at: number | null;
            newest_at: number | null;
            gaps: number;
            dropped: number;
            incomplete: boolean;
        };
        HistoryPage: {
            events: components["schemas"]["HistoryEvent"][];
            next_cursor: string | null;
            coverage: components["schemas"]["HistoryCoverage"];
        };
        HistoryBucket: {
            time: number;
            inbound: number;
            outbound: number;
            networks: {
                [key: string]: number;
            };
            rx_bps: number | null;
            tx_bps: number | null;
            sample_count?: number;
            expected_samples?: number;
            partial?: boolean;
        };
        HistoryTrends: {
            buckets: components["schemas"]["HistoryBucket"][];
            coverage: components["schemas"]["HistoryCoverage"];
        };
        HistorySummary: {
            /** @enum {string|null} */
            window: "1h" | "24h" | "7d" | "30d" | null;
            accepted_requests: number;
            observed_departures: number;
            same_host_returns: number;
            coverage: components["schemas"]["HistoryCoverage"];
        };
        AlertIncident: {
            id: string;
            /** @enum {string} */
            rule: "peer_data" | "low_outbound" | "policy_failure" | "recording_failure";
            /** @enum {string} */
            state: "active" | "resolved";
            raised_at: number;
            resolved_at: number | null;
            acknowledged_at: number | null;
            message: string;
        };
        AlertInbox: {
            incidents: components["schemas"]["AlertIncident"][];
            persistence_degraded: boolean;
        };
        AlertSettings: {
            revision: number;
            rules: {
                peer_data: boolean;
                low_outbound: boolean;
                policy_failure: boolean;
                recording_failure: boolean;
            };
        };
        RpcDiagnostics: {
            active: number;
            queued: number;
            capacity: number;
            queue_limit: number;
            calls: number;
            failures: number;
            methods: {
                method: string;
                samples: number;
                average_ms: number;
                p95_ms: number;
                failures: number;
            }[];
        };
        RecorderHealth: {
            enabled: boolean;
            available: boolean;
            queued: number;
            dropped: number;
            error: string | null;
            started_at: number | null;
        };
        MonitoringDiagnostics: {
            generated_at: number;
            build: {
                version: string;
                revision: string;
            };
            peers: {
                connected: boolean | null;
                last_success_at: number | null;
                age_seconds: number | null;
                count: number;
            };
            rpc: components["schemas"]["RpcDiagnostics"];
            geoip: {
                state: string;
            };
            policy: {
                mode: string;
                state: string;
                failure: boolean;
            };
            recorder: components["schemas"]["RecorderHealth"];
            operations?: components["schemas"]["OperationalDiagnostics"];
        };
        KeepAnnotation: {
            address: string;
            label: string;
            note: string;
        };
        AnnotationsResponse: {
            revision: number;
            annotations: components["schemas"]["KeepAnnotation"][];
        };
        PolicyViewState: {
            query: string;
            /** @enum {string} */
            status: "" | "candidate" | "protected" | "observing" | "unknown";
            network: string;
            /** @enum {integer} */
            page_size: 0 | 10 | 20 | 30 | 40 | 50;
        };
        PeerViewState: {
            query: string;
            networks: ("ipv4" | "ipv6" | "onion" | "i2p" | "cjdns")[];
            filter: components["schemas"]["ViewFilter"] | null;
            private_mode: boolean;
            columns: string[];
            sort: {
                key: string | null;
                /** @enum {string|null} */
                direction: "ascending" | "descending" | null;
            };
        };
        ViewFilter: {
            /** @enum {string} */
            kind: "all";
            filters: components["schemas"]["ViewFilter"][];
        } | {
            /** @enum {string} */
            kind: "network" | "provider" | "country" | "software" | "services" | "conntype" | "direction" | "hosting" | "others" | "insight";
            key: string;
        };
        SavedView: {
            id: string;
            name: string;
            /** @enum {string} */
            kind: "peers" | "policy";
            state: components["schemas"]["PeerViewState"] | components["schemas"]["PolicyViewState"];
        };
        SavedViewsResponse: {
            revision: number;
            views: components["schemas"]["SavedView"][];
        };
        HistorySettingsUpdate: {
            expected_revision: number;
            enabled: boolean;
        };
        AlertSettingsUpdate: {
            expected_revision: number;
            rules: {
                peer_data: boolean;
                low_outbound: boolean;
                policy_failure: boolean;
                recording_failure: boolean;
            };
        };
        AlertAcknowledge: {
            id: string;
        };
        AnnotationUpdate: {
            expected_revision: number;
            address: string;
            label: string;
            note: string;
        };
        SavedViewUpdate: {
            expected_revision: number;
            /** @enum {string} */
            operation: "create";
            name: string;
            /** @enum {string} */
            kind: "peers" | "policy";
            state: components["schemas"]["PeerViewState"] | components["schemas"]["PolicyViewState"];
        } | {
            expected_revision: number;
            /** @enum {string} */
            operation: "update";
            id: string;
            state: components["schemas"]["PeerViewState"] | components["schemas"]["PolicyViewState"];
        } | {
            expected_revision: number;
            /** @enum {string} */
            operation: "rename";
            id: string;
            name: string;
        } | {
            expected_revision: number;
            /** @enum {string} */
            operation: "delete";
            id: string;
        };
        HistoryConnection: {
            id: string;
            epoch_id: string;
            address: string;
            host: string;
            network: string;
            connection_type: string;
            transport: string;
            software: string;
            peer_id: number;
            reported_connected_at: number;
            first_observed_at: number;
            last_observed_at: number;
            /** @enum {string} */
            direction: "inbound" | "outbound";
            baseline: boolean;
            departure_observed_at: number | null;
            departure_lower_at: number | null;
            ended_at: number | null;
            end_reason: string | null;
            return_connection_id: string | null;
            return_observed_at: number | null;
            return_ambiguous: boolean;
            ambiguity_observed_at?: number | null;
        };
        HistoryAction: {
            id: string;
            /** @enum {string} */
            source: "manual" | "policy";
            kind: string;
            requested_at: number;
            outcome_at: number | null;
            /** @enum {string} */
            outcome: "requested" | "succeeded" | "failed" | "uncertain";
            connection_id: string | null;
            host: string | null;
            address: string | null;
            peer_id: number | null;
            epoch_id: string | null;
            /** @enum {string} */
            linkage: "exact_connection" | "snapshot_target" | "same_address" | "legacy_unlinked" | "ambiguous";
        };
        HistoryConnectionsPage: {
            connections: components["schemas"]["HistoryConnection"][];
            next_cursor: string | null;
            coverage: components["schemas"]["HistoryCoverage"];
        };
        HistoryAttemptsPage: {
            attempts: components["schemas"]["HistoryAction"][];
            next_cursor: string | null;
            coverage: components["schemas"]["HistoryCoverage"];
        };
        HistoryInspection: {
            connection: components["schemas"]["HistoryConnection"] | null;
            recording: boolean;
            observed_at: number;
            /** @enum {string} */
            linkage: "exact_connection" | "unavailable";
        };
        HistoryInspectionRequest: {
            id: number;
            addr: string;
            conntime: number;
            network: string;
            inbound: boolean;
            connection_type: string;
            transport_protocol_type: string | null;
            session_id: string | null;
        };
        PolicyOutcomeReport: {
            from: number;
            to: number;
            linkage_started_at: number | null;
            coverage: components["schemas"]["HistoryCoverage"];
            requests: {
                requested: number;
                accepted: number;
                failed: number;
                uncertain: number;
                pending: number;
                legacy_unlinked: number;
            };
            cohorts: {
                targets: number;
                departed: number;
                returned: number;
                none_yet: number;
                ambiguous: number;
                censored: number;
            };
            return_bands: {
                under_5m: number;
                from_5m_to_30m: number;
                from_30m_to_1h: number;
                over_1h: number;
            };
            horizons: {
                seconds: number;
                eligible: number;
                returned: number;
                no_return_observed: number;
                excluded: number;
            }[];
        };
        HistoryMarker: {
            time: number;
            end_time: number;
            /** @enum {string} */
            kind: "policy" | "alert" | "gap";
            count: number;
            label: string;
        };
        HistoryMarkers: {
            markers: components["schemas"]["HistoryMarker"][];
            coverage: components["schemas"]["HistoryCoverage"];
        };
        StorageStatistics: {
            database_bytes: number;
            wal_bytes: number;
            shm_bytes: number;
            page_size: number;
            allocated_pages: number;
            reusable_pages: number;
            events: number;
            buckets: number;
            connections: number;
            actions: number;
            intervals: number;
            event_limit: number;
            bucket_limit: number;
            connection_limit: number;
            action_limit: number;
            interval_limit: number;
            database_limit_bytes: number;
            wal_limit_bytes: number;
            oldest_at: number | null;
            coverage_shortened: boolean;
            checkpoint_blocked: boolean;
        };
        OperationalDiagnostics: {
            sampled_at: number | null;
            stale: boolean;
            error: string | null;
            process: {
                rss_bytes: number;
                heap_used_bytes: number;
                heap_total_bytes: number;
                heap_limit_bytes: number;
                event_loop_p95_ms: number;
            } | null;
            volume: {
                total_bytes: number;
                available_bytes: number;
                free_bytes: number;
            } | null;
            storage: components["schemas"]["StorageStatistics"] | null;
        };
        BackupJob: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            state: "preparing" | "capturing" | "packaging" | "ready" | "failed" | "cancelled";
            created_at: number;
            expires_at: number | null;
            bytes: number | null;
            error: string | null;
        };
        BackupCreate: Record<string, never>;
        BackupDelete: {
            /** Format: uuid */
            id: string;
        };
        BackupDeleted: {
            /** @enum {boolean} */
            success: true;
        };
    };
    responses: {
        /** @description Browser requests whose Origin host does not match Host are rejected. Reverse proxies must preserve the external Host header. Management is also rejected when BPM_ADMIN_TOKEN is not configured (code: management_disabled). */
        CrossOriginRequest: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorResponse"];
            };
        };
        /** @description Missing or incorrect admin token. The action was not executed. */
        AdminRequired: {
            headers: {
                "WWW-Authenticate"?: string;
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorResponse"];
            };
        };
        /** @description Anonymous authentication cooldown for the client address (socket by default, or the first untrusted hop supplied by explicitly trusted proxies). Invalid credentials are rejected until Retry-After expires. Invalid credentials from untracked addresses are also rejected while all 1,024 active windows are occupied. Valid admin tokens remain usable during cooldowns and storage saturation without clearing anonymous failure history. */
        AdminRateLimited: {
            headers: {
                "Retry-After"?: string;
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorResponse"];
            };
        };
        /** @description RPC capacity exhausted (8 active calls and 32 queued calls). No RPC was dispatched for the rejected operation. Mutations are never retried automatically. */
        RpcBusy: {
            headers: {
                /** @description Retry delay in seconds. */
                "Retry-After"?: 1;
                [name: string]: unknown;
            };
            content: {
                /**
                 * @example {
                 *       "detail": "Bitcoin RPC is busy; try again shortly",
                 *       "code": "rpc_busy"
                 *     }
                 */
                "application/json": components["schemas"]["ErrorResponse"];
            };
        };
        /** @description Detailed viewing requires a valid viewing or administrator bearer token in authenticated and redacted modes. The response has code view_required. */
        ViewRequired: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorResponse"];
            };
        };
        /** @description Anonymous viewing authentication has been throttled. Valid credentials remain usable. The response has code view_rate_limited. */
        ViewRateLimited: {
            headers: {
                /** @description Seconds until anonymous authentication may be retried. */
                "Retry-After"?: number;
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorResponse"];
            };
        };
    };
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type AddressRequest = components['schemas']['AddressRequest'];
export type PeerIdRequest = components['schemas']['PeerIdRequest'];
export type ErrorResponse = components['schemas']['ErrorResponse'];
export type UpdateStatus = components['schemas']['UpdateStatus'];
export type ProviderHealth = components['schemas']['ProviderHealth'];
export type ConnectivityStatus = components['schemas']['ConnectivityStatus'];
export type BitcoinNetwork = components['schemas']['BitcoinNetwork'];
export type EnabledRequest = components['schemas']['EnabledRequest'];
export type Peer = components['schemas']['Peer'];
export type GeoMetadata = components['schemas']['GeoMetadata'];
export type NetworkFamily = components['schemas']['NetworkFamily'];
export type PeerDirection = components['schemas']['PeerDirection'];
export type PeerStatus = components['schemas']['PeerStatus'];
export type PeerSnapshot = components['schemas']['PeerSnapshot'];
export type NodeAddress = components['schemas']['NodeAddress'];
export type NetworkDetails = components['schemas']['NetworkDetails'];
export type NetworkSummary = components['schemas']['NetworkSummary'];
export type NetworkScores = components['schemas']['NetworkScores'];
export type NodeTraffic = components['schemas']['NodeTraffic'];
export type NodeMetrics = components['schemas']['NodeMetrics'];
export type GeoDatabaseStats = components['schemas']['GeoDatabaseStats'];
export type GeoStats = components['schemas']['GeoStats'];
export type DashboardBlockchain = components['schemas']['DashboardBlockchain'];
export type LastBlock = components['schemas']['LastBlock'];
export type DashboardInfo = components['schemas']['DashboardInfo'];
export type RecentBlock = components['schemas']['RecentBlock'];
export type RecentBlocksSummary = components['schemas']['RecentBlocksSummary'];
export type RecentBlocksResponse = components['schemas']['RecentBlocksResponse'];
export type ChainTip = components['schemas']['ChainTip'];
export type ChainTipsSummary = components['schemas']['ChainTipsSummary'];
export type ChainTipsResponse = components['schemas']['ChainTipsResponse'];
export type MempoolData = components['schemas']['MempoolData'];
export type BlockchainData = components['schemas']['BlockchainData'];
export type MempoolResponse = components['schemas']['MempoolResponse'];
export type BlockchainResponse = components['schemas']['BlockchainResponse'];
export type ActionResponse = components['schemas']['ActionResponse'];
export type BansResponse = components['schemas']['BansResponse'];
export type BanEntry = components['schemas']['BanEntry'];
export type SuccessResponse = components['schemas']['SuccessResponse'];
export type GeoUpdateResponse = components['schemas']['GeoUpdateResponse'];
export type GeoDbOnlyResponse = components['schemas']['GeoDbOnlyResponse'];
export type GeoAutoUpdateResponse = components['schemas']['GeoAutoUpdateResponse'];
export type StatsResponse = components['schemas']['StatsResponse'];
export type RpcInfo = components['schemas']['RpcInfo'];
export type ConfigResponse = components['schemas']['ConfigResponse'];
export type HealthResponse = components['schemas']['HealthResponse'];
export type SystemConnectedEvent = components['schemas']['SystemConnectedEvent'];
export type AccessResponse = components['schemas']['AccessResponse'];
export type OutboundPreferences = components['schemas']['OutboundPreferences'];
export type OutboundPolicyResponse = components['schemas']['OutboundPolicyResponse'];
export type OutboundPreferenceRequest = components['schemas']['OutboundPreferenceRequest'];
export type CountRange = components['schemas']['CountRange'];
export type ViewingAggregateResponse = components['schemas']['ViewingAggregateResponse'];
export type AuthenticationResponse = components['schemas']['AuthenticationResponse'];
export type WalletTickerPreferences = components['schemas']['WalletTickerPreferences'];
export type WalletPreferencesResponse = components['schemas']['WalletPreferencesResponse'];
export type WalletRow = components['schemas']['WalletRow'];
export type WalletSnapshot = components['schemas']['WalletSnapshot'];
export type PeerPolicyConfig = components['schemas']['PeerPolicyConfig'];
export type PeerPolicyPeer = components['schemas']['PeerPolicyPeer'];
export type PeerPolicyEvent = components['schemas']['PeerPolicyEvent'];
export type PeerPolicySnapshot = components['schemas']['PeerPolicySnapshot'];
export type PeerPolicyRequest = components['schemas']['PeerPolicyRequest'];
export type PeerPolicyProposalEntry = components['schemas']['PeerPolicyProposalEntry'];
export type PeerPolicyProposal = components['schemas']['PeerPolicyProposal'];
export type PeerPolicyResults = components['schemas']['PeerPolicyResults'];
export type PeerPolicyStatus = components['schemas']['PeerPolicyStatus'];
export type HistorySettings = components['schemas']['HistorySettings'];
export type HistoryEvent = components['schemas']['HistoryEvent'];
export type HistoryCoverage = components['schemas']['HistoryCoverage'];
export type HistoryPage = components['schemas']['HistoryPage'];
export type HistoryBucket = components['schemas']['HistoryBucket'];
export type HistoryTrends = components['schemas']['HistoryTrends'];
export type HistorySummary = components['schemas']['HistorySummary'];
export type AlertIncident = components['schemas']['AlertIncident'];
export type AlertInbox = components['schemas']['AlertInbox'];
export type AlertSettings = components['schemas']['AlertSettings'];
export type RpcDiagnostics = components['schemas']['RpcDiagnostics'];
export type RecorderHealth = components['schemas']['RecorderHealth'];
export type MonitoringDiagnostics = components['schemas']['MonitoringDiagnostics'];
export type KeepAnnotation = components['schemas']['KeepAnnotation'];
export type AnnotationsResponse = components['schemas']['AnnotationsResponse'];
export type PolicyViewState = components['schemas']['PolicyViewState'];
export type PeerViewState = components['schemas']['PeerViewState'];
export type ViewFilter = components['schemas']['ViewFilter'];
export type SavedView = components['schemas']['SavedView'];
export type SavedViewsResponse = components['schemas']['SavedViewsResponse'];
export type HistorySettingsUpdate = components['schemas']['HistorySettingsUpdate'];
export type AlertSettingsUpdate = components['schemas']['AlertSettingsUpdate'];
export type AlertAcknowledge = components['schemas']['AlertAcknowledge'];
export type AnnotationUpdate = components['schemas']['AnnotationUpdate'];
export type SavedViewUpdate = components['schemas']['SavedViewUpdate'];
export type HistoryConnection = components['schemas']['HistoryConnection'];
export type HistoryAction = components['schemas']['HistoryAction'];
export type HistoryConnectionsPage = components['schemas']['HistoryConnectionsPage'];
export type HistoryAttemptsPage = components['schemas']['HistoryAttemptsPage'];
export type HistoryInspection = components['schemas']['HistoryInspection'];
export type HistoryInspectionRequest = components['schemas']['HistoryInspectionRequest'];
export type PolicyOutcomeReport = components['schemas']['PolicyOutcomeReport'];
export type HistoryMarker = components['schemas']['HistoryMarker'];
export type HistoryMarkers = components['schemas']['HistoryMarkers'];
export type StorageStatistics = components['schemas']['StorageStatistics'];
export type OperationalDiagnostics = components['schemas']['OperationalDiagnostics'];
export type BackupJob = components['schemas']['BackupJob'];
export type BackupCreate = components['schemas']['BackupCreate'];
export type BackupDelete = components['schemas']['BackupDelete'];
export type BackupDeleted = components['schemas']['BackupDeleted'];
export type ResponseCrossOriginRequest = components['responses']['CrossOriginRequest'];
export type ResponseAdminRequired = components['responses']['AdminRequired'];
export type ResponseAdminRateLimited = components['responses']['AdminRateLimited'];
export type ResponseRpcBusy = components['responses']['RpcBusy'];
export type ResponseViewRequired = components['responses']['ViewRequired'];
export type ResponseViewRateLimited = components['responses']['ViewRateLimited'];
export type $defs = Record<string, never>;
export interface operations {
    list_peers_api_peers_get: {
        parameters: {
            query?: {
                /** @description Case-insensitive true/1/yes/on or false/0/no/off; omitted defaults to false. */
                include_status?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Peer"][] | components["schemas"]["PeerSnapshot"];
                };
            };
            401: components["responses"]["ViewRequired"];
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["ViewRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    connect_peer_api_peer_connect_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AddressRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActionResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Request body exceeds 64 KiB */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    disconnect_peer_api_peer_disconnect_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PeerIdRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActionResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Request body exceeds 64 KiB */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    ban_peer_api_peer_ban_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PeerIdRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActionResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Request body exceeds 64 KiB */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    unban_peer_api_peer_unban_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AddressRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActionResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Request body exceeds 64 KiB */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_bans_api_bans_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BansResponse"];
                };
            };
            401: components["responses"]["ViewRequired"];
            429: components["responses"]["ViewRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    clear_bans_api_bans_clear_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActionResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            429: components["responses"]["AdminRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    dashboard_info_api_info_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DashboardInfo"];
                };
            };
            401: components["responses"]["ViewRequired"];
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["ViewRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    mempool_api_mempool_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MempoolResponse"];
                };
            };
            401: components["responses"]["ViewRequired"];
            429: components["responses"]["ViewRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    blockchain_api_blockchain_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BlockchainResponse"];
                };
            };
            401: components["responses"]["ViewRequired"];
            429: components["responses"]["ViewRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    recent_blocks_api_blocks_recent_get: {
        parameters: {
            query?: {
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RecentBlocksResponse"];
                };
            };
            401: components["responses"]["ViewRequired"];
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["ViewRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    rpc_info_api_rpc_info_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RpcInfo"];
                };
            };
            401: components["responses"]["ViewRequired"];
            429: components["responses"]["ViewRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    chain_tips_api_chain_tips_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChainTipsResponse"];
                };
            };
            401: components["responses"]["ViewRequired"];
            429: components["responses"]["ViewRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    connectivity_api_connectivity_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConnectivityStatus"];
                };
            };
            401: components["responses"]["ViewRequired"];
            429: components["responses"]["ViewRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    acknowledge_connectivity_prompt_api_connectivity_api_prompt_ack_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SuccessResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            429: components["responses"]["AdminRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    toggle_geoip_api_api_geodb_toggle_db_only_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Retired endpoint. Response identifies the replacement and asks old dashboard tabs to reload. */
            410: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    toggle_auto_update_api_geodb_toggle_auto_update_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Retired endpoint. Response identifies the replacement and asks old dashboard tabs to reload. */
            410: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    update_database_api_geodb_update_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GeoUpdateResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            429: components["responses"]["AdminRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    stats_api_stats_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StatsResponse"];
                };
            };
            401: components["responses"]["ViewRequired"];
            429: components["responses"]["ViewRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    config_api_config_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConfigResponse"];
                };
            };
            401: components["responses"]["ViewRequired"];
            429: components["responses"]["ViewRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    system_stream_api_stream_system_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Server-sent events: a connected message followed by RPC-only node metric samples, at most once every five seconds. The legacy path and system event name are retained. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "text/event-stream": string;
                };
            };
            401: components["responses"]["ViewRequired"];
            429: components["responses"]["ViewRateLimited"];
        };
    };
    dashboard__get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "text/html": string;
                };
            };
        };
    };
    verify_admin_token: {
        parameters: {
            query?: never;
            header?: {
                /** @description Set to 1 to create a remembered browser session; requires an explicit valid bearer credential and same-origin Origin. */
                "X-BPM-Remember"?: "1";
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Token accepted */
            200: {
                headers: {
                    /** @description Issued only for successful opted-in browser login. Opaque host-only session cookie; Path=/api, Max-Age=2592000, HttpOnly, SameSite=Strict, Secure for HTTPS. */
                    "Set-Cookie"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuthenticationResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            429: components["responses"]["AdminRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    set_geodb_db_only: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EnabledRequest"];
            };
        };
        responses: {
            /** @description Authoritative saved setting. Identical requests do not rewrite settings or reset scheduling. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GeoDbOnlyResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Request body exceeds 64 KiB. */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing or non-boolean enabled value. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    set_geodb_auto_update: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EnabledRequest"];
            };
        };
        responses: {
            /** @description Authoritative saved setting. Identical requests do not rewrite settings or reset scheduling. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GeoAutoUpdateResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Request body exceeds 64 KiB. */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing or non-boolean enabled value. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            503: components["responses"]["RpcBusy"];
            /** @description HTTP request failure (including unexpected internal failures). */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    healthz: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description HTTP server is listening; this does not assert Bitcoin RPC readiness. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthResponse"];
                };
            };
        };
    };
    viewing_access_mode: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AccessResponse"];
                };
            };
            /** @description HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    verify_viewing_token: {
        parameters: {
            query?: never;
            header?: {
                /** @description Set to 1 to create a remembered browser session; requires an explicit valid bearer credential and same-origin Origin. */
                "X-BPM-Remember"?: "1";
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    /** @description Issued only for successful opted-in browser login: a viewing session, plus a separate management session for administrator credentials. Opaque host-only cookies; Path=/api, Max-Age=2592000, HttpOnly, SameSite=Strict, Secure for HTTPS. */
                    "Set-Cookie"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuthenticationResponse"];
                };
            };
            401: components["responses"]["ViewRequired"];
            /** @description Viewing authentication is unavailable (viewing_disabled) or the request Origin does not match. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["ViewRateLimited"];
            /** @description HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_optional_outbound_policy: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OutboundPolicyResponse"];
                };
            };
            401: components["responses"]["ViewRequired"];
            429: components["responses"]["ViewRateLimited"];
            /** @description HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    set_optional_outbound_preference: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OutboundPreferenceRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OutboundPolicyResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Invalid preference or enabled value. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    redacted_viewing_aggregate: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Allowed coarse cached summary */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ViewingAggregateResponse"];
                };
            };
            401: components["responses"]["ViewRequired"];
            429: components["responses"]["ViewRateLimited"];
            /** @description HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    logout_view_sessions: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Browser sessions revoked and cookies cleared. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SuccessResponse"];
                };
            };
            403: components["responses"]["CrossOriginRequest"];
            /** @description HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    logout_admin_sessions: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Browser sessions revoked and cookies cleared. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SuccessResponse"];
                };
            };
            403: components["responses"]["CrossOriginRequest"];
            /** @description HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_wallet_balances: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WalletSnapshot"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            429: components["responses"]["AdminRateLimited"];
            /** @description Wallet availability, preference validation, or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_wallet_ticker_preferences: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WalletPreferencesResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            429: components["responses"]["AdminRateLimited"];
            /** @description Wallet availability, preference validation, or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    set_wallet_ticker_preferences: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WalletTickerPreferences"];
            };
        };
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WalletPreferencesResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            429: components["responses"]["AdminRateLimited"];
            /** @description Wallet availability, preference validation, or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_peer_policy: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PeerPolicySnapshot"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            429: components["responses"]["AdminRateLimited"];
            /** @description Policy availability, validation, or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    configure_peer_policy: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PeerPolicyRequest"];
            };
        };
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PeerPolicySnapshot"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Configuration revision conflict. Refresh before making another change. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Policy availability, validation, or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_peer_policy_status: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PeerPolicyStatus"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            429: components["responses"]["AdminRateLimited"];
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_history_settings: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistorySettings"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    post_api_history_settings: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["HistorySettingsUpdate"];
            };
        };
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistorySettings"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_history_events: {
        parameters: {
            query?: {
                window?: "1h" | "24h" | "7d" | "30d";
                limit?: number;
                cursor?: string;
                source?: "peer" | "manual" | "policy";
                kind?: string;
                search?: string;
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                from?: number;
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                to?: number;
                host?: string;
                connection_id?: string;
                action_id?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistoryPage"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_history_trends: {
        parameters: {
            query?: {
                window?: "1h" | "24h" | "7d" | "30d";
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                from?: number;
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                to?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistoryTrends"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_history_summary: {
        parameters: {
            query?: {
                window?: "1h" | "24h" | "7d" | "30d";
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                from?: number;
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                to?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistorySummary"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_diagnostics: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MonitoringDiagnostics"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_alerts: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AlertInbox"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    post_api_alerts: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AlertAcknowledge"];
            };
        };
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AlertInbox"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_alerts_settings: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AlertSettings"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    post_api_alerts_settings: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AlertSettingsUpdate"];
            };
        };
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AlertSettings"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_peer_policy_annotations: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AnnotationsResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    post_api_peer_policy_annotations: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AnnotationUpdate"];
            };
        };
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AnnotationsResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_saved_views: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SavedViewsResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    post_api_saved_views: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SavedViewUpdate"];
            };
        };
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SavedViewsResponse"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_history_connections: {
        parameters: {
            query?: {
                window?: "1h" | "24h" | "7d" | "30d";
                limit?: number;
                cursor?: string;
                source?: "peer" | "manual" | "policy";
                kind?: string;
                search?: string;
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                from?: number;
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                to?: number;
                host?: string;
                connection_id?: string;
                action_id?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistoryConnectionsPage"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_history_connection: {
        parameters: {
            query: {
                connection_id: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistoryConnection"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_history_policy_outcomes: {
        parameters: {
            query?: {
                window?: "1h" | "24h" | "7d" | "30d";
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                from?: number;
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                to?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PolicyOutcomeReport"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_history_policy_attempts: {
        parameters: {
            query?: {
                window?: "1h" | "24h" | "7d" | "30d";
                limit?: number;
                cursor?: string;
                source?: "peer" | "manual" | "policy";
                kind?: string;
                search?: string;
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                from?: number;
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                to?: number;
                host?: string;
                connection_id?: string;
                action_id?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistoryAttemptsPage"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_api_history_markers: {
        parameters: {
            query?: {
                window?: "1h" | "24h" | "7d" | "30d";
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                from?: number;
                /** @description Absolute epoch seconds; provide from and to together, omit window, maximum span30days; interval[from,to). */
                to?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistoryMarkers"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    post_api_history_inspection: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["HistoryInspectionRequest"];
            };
        };
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistoryInspection"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_backup_status: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BackupJob"] | null;
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    post_create_backup: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BackupCreate"];
            };
        };
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BackupJob"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    post_delete_backup: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BackupDelete"];
            };
        };
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BackupDeleted"];
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_download_backup: {
        parameters: {
            query: {
                id: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful administrator-only response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/octet-stream": string;
                };
            };
            401: components["responses"]["AdminRequired"];
            403: components["responses"]["CrossOriginRequest"];
            /** @description Backup is missing, expired or not ready. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Revision conflict; reload without replaying the edit. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid request. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            429: components["responses"]["AdminRateLimited"];
            /** @description Feature or persistence is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Policy availability or HTTP request failure. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
}

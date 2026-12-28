package commune.api.web;

final class Route {
    final String resource;
    final String id;
    final String action;
    final boolean lookup;
    final String lookupName;
    final boolean dashboard;
    final boolean metadata;

    Route(String resource, String id, String action, boolean lookup, String lookupName) {
        this(resource, id, action, lookup, lookupName, false, false);
    }

    private Route(String resource, String id, String action, boolean lookup,
            String lookupName, boolean dashboard) {
        this(resource, id, action, lookup, lookupName, dashboard, false);
    }

    private Route(String resource, String id, String action, boolean lookup,
            String lookupName, boolean dashboard, boolean metadata) {
        this.resource = resource;
        this.id = id;
        this.action = action;
        this.lookup = lookup;
        this.lookupName = lookupName;
        this.dashboard = dashboard;
        this.metadata = metadata;
    }

    static Route lookup(String nom) {
        return new Route(null, null, null, true, nom);
    }

    static Route dashboard() {
        return new Route("dashboard", null, null, false, null, true);
    }

    static Route metadata() {
        return new Route(null, null, null, false, null, false, true);
    }
}

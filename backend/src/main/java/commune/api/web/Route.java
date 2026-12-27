package commune.api.web;

final class Route {
    final String resource;
    final String id;
    final String action;
    final boolean lookup;
    final String lookupName;
    final boolean dashboard;

    Route(String resource, String id, String action, boolean lookup, String lookupName) {
        this(resource, id, action, lookup, lookupName, false);
    }

    private Route(String resource, String id, String action, boolean lookup,
            String lookupName, boolean dashboard) {
        this.resource = resource;
        this.id = id;
        this.action = action;
        this.lookup = lookup;
        this.lookupName = lookupName;
        this.dashboard = dashboard;
    }

    static Route lookup(String nom) {
        return new Route(null, null, null, true, nom);
    }

    static Route dashboard() {
        return new Route("dashboard", null, null, false, null, true);
    }
}

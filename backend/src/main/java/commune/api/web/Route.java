package commune.api.web;

final class Route {
    final String resource;
    final String id;
    final String action;
    final boolean lookup;
    final String lookupName;

    Route(String resource, String id, String action, boolean lookup, String lookupName) {
        this.resource = resource;
        this.id = id;
        this.action = action;
        this.lookup = lookup;
        this.lookupName = lookupName;
    }

    static Route lookup(String nom) {
        return new Route(null, null, null, true, nom);
    }
}

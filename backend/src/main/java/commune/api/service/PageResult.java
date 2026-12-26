package commune.api.service;

import bean.ClassMAPTable;

import java.util.List;

public class PageResult {
    private final List<ClassMAPTable> rows;
    private final int total;

    public PageResult(List<ClassMAPTable> rows, int total) {
        this.rows = rows;
        this.total = total;
    }

    public List<ClassMAPTable> getRows() {
        return rows;
    }

    public int getTotal() {
        return total;
    }
}

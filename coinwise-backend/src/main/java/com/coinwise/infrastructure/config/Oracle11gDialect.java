package com.coinwise.infrastructure.config;

import org.hibernate.dialect.DatabaseVersion;
import org.hibernate.dialect.OracleDialect;
import org.hibernate.dialect.pagination.LegacyOracleLimitHandler;
import org.hibernate.dialect.pagination.LimitHandler;
import org.hibernate.query.sqm.FetchClauseType;

/**
 * Custom Oracle 11g Dialect for Hibernate 6.
 * Disables the Oracle 12c+ FETCH FIRST / OFFSET clause so Hibernate 6
 * correctly emulates pagination using Oracle 11g window functions / ROWNUM.
 */
public class Oracle11gDialect extends OracleDialect {

    private final LimitHandler limitHandler;

    public Oracle11gDialect() {
        super(DatabaseVersion.make(11, 2));
        this.limitHandler = new LegacyOracleLimitHandler(DatabaseVersion.make(11, 2));
    }

    public Oracle11gDialect(DatabaseVersion version) {
        super(version);
        this.limitHandler = new LegacyOracleLimitHandler(version);
    }

    @Override
    public LimitHandler getLimitHandler() {
        return this.limitHandler;
    }

    @Override
    public boolean supportsFetchClause(FetchClauseType type) {
        return false;
    }

    @Override
    public boolean supportsOffsetInSubquery() {
        return false;
    }
}

package dev.cityline.pass.common;

import java.time.LocalDate;
import java.time.ZoneId;

/** The pass office operates on India Standard Time regardless of where the JVM runs. */
public final class Time {

    public static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private Time() {
    }

    public static LocalDate today() {
        return LocalDate.now(ZONE);
    }
}

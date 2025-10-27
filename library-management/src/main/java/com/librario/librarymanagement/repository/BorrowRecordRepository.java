package com.librario.librarymanagement.repository;

import com.librario.librarymanagement.entity.BorrowRecord;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BorrowRecordRepository extends JpaRepository<BorrowRecord, Long> { }

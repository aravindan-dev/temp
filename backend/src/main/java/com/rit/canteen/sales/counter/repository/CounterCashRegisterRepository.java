package com.rit.canteen.sales.counter.repository;

import com.rit.canteen.sales.counter.model.CounterCashRegister;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface CounterCashRegisterRepository extends JpaRepository<CounterCashRegister, Long> {
    Optional<CounterCashRegister> findByRegisterDate(LocalDate registerDate);
}

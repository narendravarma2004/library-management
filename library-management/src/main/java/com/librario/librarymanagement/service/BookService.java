package com.librario.librarymanagement.service;

import com.librario.librarymanagement.entity.Book;
import com.librario.librarymanagement.repository.BookRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class BookService {

    @Autowired
    private BookRepository bookRepository;
    public boolean deleteBookById(Long id) {
        if (bookRepository.existsById(id)) {
            bookRepository.deleteById(id);
            return true;
        }
        return false;
    }


    public Book save(Book book) {
        return bookRepository.save(book);
    }

    public Optional<Book> findById(Long id) {
        return bookRepository.findById(id);
    }

    public void deleteById(Long id) {
        bookRepository.deleteById(id);
    }

    public List<Book> search(Optional<String> title, Optional<String> author, Optional<Long> categoryId, Optional<Boolean> available) {
        Specification<Book> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            title.ifPresent(t -> predicates.add(cb.like(cb.lower(root.get("title")), "%" + t.toLowerCase() + "%")));
            author.ifPresent(a -> predicates.add(cb.like(cb.lower(root.get("author")), "%" + a.toLowerCase() + "%")));
            categoryId.ifPresent(catId -> {
                Join<Object,Object> join = root.join("categories");
                predicates.add(cb.equal(join.get("id"), catId));
            });
            available.ifPresent(av -> predicates.add(cb.equal(root.get("available"), av)));

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return bookRepository.findAll(spec);
    }
}

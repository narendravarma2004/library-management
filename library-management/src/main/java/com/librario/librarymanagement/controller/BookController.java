package com.librario.librarymanagement.controller;

import com.librario.librarymanagement.entity.Book;
import com.librario.librarymanagement.service.BookService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/books")
public class BookController {

    @Autowired
    private BookService bookService;

    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    @PostMapping
    public ResponseEntity<Book> addBook(@RequestBody Book book) {
        return ResponseEntity.ok(bookService.save(book));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    @PutMapping("/{id}")
    public ResponseEntity<Book> updateBook(@PathVariable Long id, @RequestBody Book updatedBook) {
        Optional<Book> existing = bookService.findById(id);
        if (existing.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        updatedBook.setId(id);
        return ResponseEntity.ok(bookService.save(updatedBook));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBook(@PathVariable Long id) {
        bookService.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // Upload book with image
    @PostMapping(value = "/with-image", consumes = {"multipart/form-data"})
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<Book> addBookWithImage(
            @RequestPart("book") Book book,
            @RequestPart("image") MultipartFile image) throws IOException {
        if (image != null && !image.isEmpty()) {
            String fileName = UUID.randomUUID().toString() + "-" + image.getOriginalFilename();
            Path uploadDir = Paths.get("uploads/book-images/");
            Files.createDirectories(uploadDir);
            Path filePath = uploadDir.resolve(fileName);
            Files.write(filePath, image.getBytes());
            book.setImagePath(fileName);
        }
        Book savedBook = bookService.save(book);
        return ResponseEntity.ok(savedBook);
    }

    // Toggle availability — primary path
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    @PutMapping("/{id}/toggle-availability")
    public ResponseEntity<Book> toggleAvailability(@PathVariable Long id) {
        Optional<Book> existingBook = bookService.findById(id);
        if (existingBook.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Book book = existingBook.get();
        book.setAvailable(!book.isAvailable());
        Book updated = bookService.save(book);
        return ResponseEntity.ok(updated);
    }

    // Alias path so older frontend calls to /toggle still work
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    @PutMapping("/{id}/toggle")
    public ResponseEntity<Book> toggleAvailabilityAlias(@PathVariable Long id) {
        return toggleAvailability(id);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN', 'USER')")
    @GetMapping
    public ResponseEntity<List<Book>> searchBooks(
            @RequestParam Optional<String> title,
            @RequestParam Optional<String> author,
            @RequestParam Optional<Long> categoryId,
            @RequestParam Optional<Boolean> available) {
        return ResponseEntity.ok(bookService.search(title, author, categoryId, available));
    }
}

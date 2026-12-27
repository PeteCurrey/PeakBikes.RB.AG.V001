-- Lets staff attach a short video to extra work on a job. Photos keep their 8 MB limit in the application.
update storage.buckets
set file_size_limit = 52428800,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm']
where id = 'workshop-photos';
